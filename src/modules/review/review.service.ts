/**
 * @fileoverview Serviço de revisão humana de documentos.
 *
 * Gerencia a fila de revisão e as ações do revisor (aprovação, rejeição,
 * reprocessamento e marcação manual de duplicata). Todas as ações são
 * auditadas na tabela `review_actions`.
 *
 * @module review/review.service
 */

import { fetchReviewQueue, persistReviewAction } from './review.repository';
import prisma from '../../infra/database/client';
import { NotFoundError, InvalidStatusTransitionError } from '../../shared/errors/app.error';
import logger from '../../shared/utils/logger';
import type { ReviewQueueItemDTO } from '../../shared/types';
import { z } from 'zod';

/** Schema de validação para submissão de revisão. */
export const ReviewSubmitSchema = z.object({
  /** ID do revisor — usado para auditoria. Pode ser e-mail ou identificador interno. */
  reviewerId: z.string().min(1, 'reviewerId é obrigatório'),
  /** Ação escolhida pelo revisor. */
  action: z.enum(['APPROVED', 'REJECTED', 'REPROCESS', 'MARKED_DUPLICATE']),
  /** Campos corrigidos pelo revisor (parcial ou total). */
  correctedFields: z.record(z.string()).optional(),
  /** Observações livres para registro. */
  notes: z.string().optional(),
});

export type ReviewSubmitInput = z.infer<typeof ReviewSubmitSchema>;

/**
 * Retorna itens da fila de revisão disponíveis para o revisor.
 *
 * Usa `SELECT FOR UPDATE SKIP LOCKED` internamente para distribuir
 * itens entre revisores simultâneos sem conflito — ver ADR-005.
 *
 * @param options.limit - Máximo de itens (padrão 10, máximo 50)
 * @param options.reviewerId - Identificador do revisor para log
 * @returns Lista de documentos com campos extraídos para conferência
 */
export async function getReviewQueue(options: {
  limit: number;
  reviewerId: string;
}): Promise<ReviewQueueItemDTO[]> {
  const items = await fetchReviewQueue(Math.min(options.limit, 50));
  logger.info({ msg: 'Fila consultada', reviewerId: options.reviewerId, count: items.length });
  return items;
}

/**
 * Processa a decisão de um revisor sobre um documento.
 *
 * Transições válidas (todas a partir de `UNDER_REVIEW`):
 * - `APPROVED` → `APPROVED`
 * - `REJECTED` → `REJECTED`
 * - `REPROCESS` → `PENDING_PROCESSING` (re-enfileira)
 * - `MARKED_DUPLICATE` → `DUPLICATE`
 *
 * @param documentId - ID do documento a revisar
 * @param input - Dados da revisão validados pelo schema
 * @throws {NotFoundError} Se o documento não existir
 * @throws {InvalidStatusTransitionError} Se o documento não estiver em UNDER_REVIEW
 */
export async function submitReview(
  documentId: string,
  input: ReviewSubmitInput
): Promise<void> {
  const document = await prisma.document.findUnique({ where: { id: documentId } });
  if (!document) throw new NotFoundError('Documento', documentId);
  if (document.status !== 'UNDER_REVIEW') {
    throw new InvalidStatusTransitionError(document.status, input.action);
  }

  const newStatus = resolveNewStatus(input.action);

  await persistReviewAction({
    documentId,
    reviewerId: input.reviewerId,
    action: input.action,
    correctedFields: input.correctedFields,
    notes: input.notes,
    newStatus,
  });

  logger.info({ msg: 'Revisão registrada', documentId, action: input.action });

  if (input.action === 'REPROCESS') await requeue(documentId, document.storagePath, document.mimeType);
}

// ─── Helpers privados ─────────────────────────────────────────────────────────

/** Mapeia ação do revisor para o novo status do documento. */
function resolveNewStatus(
  action: ReviewSubmitInput['action']
): 'APPROVED' | 'REJECTED' | 'DUPLICATE' | 'PENDING_PROCESSING' {
  const map = {
    APPROVED: 'APPROVED',
    REJECTED: 'REJECTED',
    MARKED_DUPLICATE: 'DUPLICATE',
    REPROCESS: 'PENDING_PROCESSING',
  } as const;
  return map[action];
}

/** Re-enfileira um documento para reprocessamento. */
async function requeue(documentId: string, storagePath: string, mimeType: string) {
  const { documentQueue } = await import('../../infra/queue/queue');
  await documentQueue.add('process-document', { documentId, storagePath, mimeType, attemptNumber: 1 });
}
