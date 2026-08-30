/**
 * @fileoverview Repository da fila de revisão humana.
 *
 * Isolado do service para permitir testes unitários sem banco real.
 * Contém as queries SQL que usam `SELECT FOR UPDATE SKIP LOCKED`
 * para distribuição concorrente da fila (ADR-005).
 *
 * @module review/review.repository
 */

import prisma from '../../infra/database/client';
import type { ReviewQueueItemDTO } from '../../shared/types';

/**
 * Busca documentos disponíveis para revisão usando locking pessimista.
 *
 * `SELECT ... FOR UPDATE SKIP LOCKED` garante que dois revisores
 * simultâneos recebam conjuntos disjuntos de documentos. Ver ADR-005
 * para explicação da limitação de lock por transação.
 *
 * @param limit - Número máximo de itens a retornar (máx: 50)
 * @returns Lista de itens disponíveis para revisão
 */
export async function fetchReviewQueue(limit: number): Promise<ReviewQueueItemDTO[]> {
  const lockedRows = await prisma.$queryRaw<Array<{ id: string }>>`
    SELECT id FROM documents
    WHERE status = 'UNDER_REVIEW'
    ORDER BY created_at ASC
    LIMIT ${limit}
    FOR UPDATE SKIP LOCKED
  `;

  if (lockedRows.length === 0) return [];

  const ids = lockedRows.map((r) => r.id);
  const documents = await prisma.document.findMany({
    where: { id: { in: ids } },
    include: { processingResult: true },
    orderBy: { createdAt: 'asc' },
  });

  return documents.map(toReviewQueueItemDTO);
}

/**
 * Registra uma ação de revisão humana e atualiza o status do documento.
 * Executa em transação para garantir consistência.
 *
 * @param params - Dados da revisão: documentId, reviewerId, action, campos e notas
 */
export async function persistReviewAction(params: {
  documentId: string;
  reviewerId: string;
  action: 'APPROVED' | 'REJECTED' | 'REPROCESS' | 'MARKED_DUPLICATE';
  correctedFields?: Record<string, string>;
  notes?: string;
  newStatus: 'APPROVED' | 'REJECTED' | 'DUPLICATE' | 'PENDING_PROCESSING';
}): Promise<void> {
  await prisma.$transaction(async (tx) => {
    if (params.correctedFields && Object.keys(params.correctedFields).length > 0) {
      await tx.processingResult.update({
        where: { documentId: params.documentId },
        data: { extractedFields: params.correctedFields },
      });
    }

    await tx.reviewAction_.create({
      data: {
        documentId: params.documentId,
        reviewerId: params.reviewerId,
        action: params.action,
        correctedFields: params.correctedFields,
        notes: params.notes,
      },
    });

    await tx.document.update({
      where: { id: params.documentId },
      data: { status: params.newStatus },
    });
  });
}

// ─── Mapper ───────────────────────────────────────────────────────────────────

type DocumentWithResult = Awaited<
  ReturnType<typeof prisma.document.findMany>
>[number] & { processingResult: { failureReason: string | null; confidenceScore: number | null; documentType: string | null; extractedFields: unknown; suggestedFilename: string | null } | null };

function toReviewQueueItemDTO(doc: DocumentWithResult): ReviewQueueItemDTO {
  return {
    documentId: doc.id,
    originalFilename: doc.originalFilename,
    mimeType: doc.mimeType,
    status: doc.status,
    failureReason: doc.processingResult?.failureReason ?? null,
    confidenceScore: doc.processingResult?.confidenceScore ?? null,
    documentType: doc.processingResult?.documentType ?? null,
    extractedFields: (doc.processingResult?.extractedFields as Record<string, string> | null) ?? null,
    suggestedFilename: doc.processingResult?.suggestedFilename ?? null,
    storagePath: doc.storagePath,
    createdAt: doc.createdAt.toISOString(),
  };
}
