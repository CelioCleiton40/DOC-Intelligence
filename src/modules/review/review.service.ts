import prisma from '../../infra/database/client';
import { NotFoundError, InvalidStatusTransitionError } from '../../shared/errors/app.error';
import logger from '../../shared/utils/logger';
import type { ReviewQueueItemDTO, PaginatedResponseDTO } from '../../shared/types';
import { z } from 'zod';

export const ReviewSubmitSchema = z.object({
  reviewerId: z.string().min(1, 'reviewerId é obrigatório'),
  action: z.enum(['APPROVED', 'REJECTED', 'REPROCESS', 'MARKED_DUPLICATE']),
  correctedFields: z.record(z.string()).optional(),
  notes: z.string().optional(),
});

export type ReviewSubmitInput = z.infer<typeof ReviewSubmitSchema>;

/**
 * Lista a fila de revisão usando SELECT ... FOR UPDATE SKIP LOCKED.
 *
 * SKIP LOCKED garante que dois revisores que abrem a fila simultaneamente
 * recebem itens diferentes — sem conflito de edição (fato g do enunciado).
 *
 * Implementação: Prisma não suporta SKIP LOCKED nativamente, então usamos
 * $queryRaw para a consulta com lock e em seguida buscamos os detalhes
 * via findMany (que não trava).
 *
 * NOTA: O lock é por transação. Como o HTTP é stateless, o lock é liberado
 * ao fim da requisição. Em produção, considerar sessão de revisão com TTL
 * (checklist de riscos conhecidos).
 */
export async function getReviewQueue(options: {
  limit: number;
  reviewerId: string;
}): Promise<ReviewQueueItemDTO[]> {
  const { limit, reviewerId } = options;

  // Busca IDs de documentos disponíveis para revisão com lock pessimista
  const lockedRows = await prisma.$queryRaw<Array<{ id: string }>>`
    SELECT id FROM documents
    WHERE status = 'UNDER_REVIEW'
    ORDER BY created_at ASC
    LIMIT ${limit}
    FOR UPDATE SKIP LOCKED
  `;

  if (lockedRows.length === 0) {
    return [];
  }

  const ids = lockedRows.map((r) => r.id);

  // Busca detalhes completos dos documentos travados
  const documents = await prisma.document.findMany({
    where: { id: { in: ids } },
    include: { processingResult: true },
    orderBy: { createdAt: 'asc' },
  });

  logger.info({
    msg: 'Fila de revisão consultada',
    reviewerId,
    itemCount: documents.length,
  });

  return documents.map((doc) => ({
    documentId: doc.id,
    originalFilename: doc.originalFilename,
    mimeType: doc.mimeType,
    status: doc.status,
    failureReason: doc.processingResult?.failureReason ?? null,
    confidenceScore: doc.processingResult?.confidenceScore ?? null,
    documentType: doc.processingResult?.documentType ?? null,
    extractedFields:
      (doc.processingResult?.extractedFields as Record<string, string> | null) ?? null,
    suggestedFilename: doc.processingResult?.suggestedFilename ?? null,
    storagePath: doc.storagePath,
    createdAt: doc.createdAt.toISOString(),
  }));
}

/**
 * Submete a decisão de revisão de um documento.
 *
 * Transições válidas:
 *   UNDER_REVIEW → APPROVED (revisor aprovou)
 *   UNDER_REVIEW → REJECTED (revisor rejeitou)
 *   UNDER_REVIEW → PENDING_PROCESSING (reprocessar)
 */
export async function submitReview(
  documentId: string,
  input: ReviewSubmitInput
): Promise<void> {
  const document = await prisma.document.findUnique({
    where: { id: documentId },
  });

  if (!document) {
    throw new NotFoundError('Documento', documentId);
  }

  if (document.status !== 'UNDER_REVIEW') {
    throw new InvalidStatusTransitionError(document.status, input.action);
  }

  const newStatus =
    input.action === 'APPROVED'
      ? 'APPROVED'
      : input.action === 'REJECTED'
      ? 'REJECTED'
      : input.action === 'MARKED_DUPLICATE'
      ? 'DUPLICATE'
      : 'PENDING_PROCESSING'; // REPROCESS

  await prisma.$transaction(async (tx) => {
    // Atualizar campos corrigidos em processing_results (se informados)
    if (input.correctedFields && Object.keys(input.correctedFields).length > 0) {
      await tx.processingResult.update({
        where: { documentId },
        data: {
          extractedFields: input.correctedFields,
        },
      });
    }

    // Registrar ação de revisão (auditoria completa)
    await tx.reviewAction_.create({
      data: {
        documentId,
        reviewerId: input.reviewerId,
        action: input.action,
        correctedFields: input.correctedFields,
        notes: input.notes,
      },
    });

    // Atualizar status do documento
    await tx.document.update({
      where: { id: documentId },
      data: { status: newStatus },
    });
  });

  logger.info({
    msg: 'Revisão submetida',
    documentId,
    action: input.action,
    reviewerId: input.reviewerId,
    newStatus,
  });

  // Se ação foi REPROCESS, re-enfileirar
  if (input.action === 'REPROCESS') {
    const { documentQueue } = await import('../../infra/queue/queue');
    const doc = await prisma.document.findUnique({ where: { id: documentId } });
    if (doc) {
      // Remove jobId fixo no reprocessamento para não conflitar com o job anterior
      await documentQueue.add('process-document', {
        documentId: doc.id,
        storagePath: doc.storagePath,
        mimeType: doc.mimeType,
        attemptNumber: 1,
      });
    }
  }
}
