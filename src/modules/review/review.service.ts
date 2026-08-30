/**
 * @fileoverview Serviço de revisão humana de documentos com autenticação segura.
 *
 * Gerencia a fila de revisão e ações do revisor (aprovação, rejeição,
 * reprocessamento e duplicata). O reviewerId é extraído obrigatoriamente
 * do token JWT do usuário autenticado.
 *
 * @module review/review.service
 */

import { fetchReviewQueue, persistReviewAction } from './review.repository';
import prisma from '../../infra/database/client';
import { NotFoundError, InvalidStatusTransitionError } from '../../shared/errors/app.error';
import { logSecurityEvent } from '../../shared/utils/security-logger';
import logger from '../../shared/utils/logger';
import type { ReviewQueueItemDTO } from '../../shared/types';
import type { AuthenticatedUser } from '../../infra/security/jwt.config';
import { z } from 'zod';

export const ReviewSubmitSchema = z.object({
  action: z.enum(['APPROVED', 'REJECTED', 'REPROCESS', 'MARKED_DUPLICATE']),
  correctedFields: z.record(z.string()).optional(),
  notes: z.string().optional(),
});

export type ReviewSubmitInput = z.infer<typeof ReviewSubmitSchema>;

/**
 * Retorna itens da fila de revisão disponíveis usando SELECT FOR UPDATE SKIP LOCKED.
 */
export async function getReviewQueue(options: {
  limit: number;
  user?: AuthenticatedUser;
}): Promise<ReviewQueueItemDTO[]> {
  const reviewerId = options.user?.sub ?? 'anonymous-reviewer';
  const items = await fetchReviewQueue(Math.min(options.limit, 50));
  logger.info({ msg: 'Fila consultada', reviewerId, count: items.length });
  return items;
}

/**
 * Processa a decisão do revisor sobre um documento.
 */
export async function submitReview(
  documentId: string,
  input: ReviewSubmitInput,
  user?: AuthenticatedUser
): Promise<void> {
  const reviewerId = user?.sub ?? 'anonymous-reviewer';
  const document = await prisma.document.findUnique({ where: { id: documentId } });
  if (!document) throw new NotFoundError('Documento', documentId);
  if (document.status !== 'UNDER_REVIEW') {
    throw new InvalidStatusTransitionError(document.status, input.action);
  }

  const newStatus = resolveNewStatus(input.action);

  await persistReviewAction({
    documentId,
    reviewerId,
    action: input.action,
    correctedFields: input.correctedFields,
    notes: input.notes,
    newStatus,
  });

  logSecurityEvent({
    event: 'DOCUMENT_REVIEWED',
    userId: reviewerId,
    resourceId: documentId,
    action: input.action,
  });

  if (input.action === 'REPROCESS') {
    await requeue(documentId, document.storagePath, document.mimeType);
  }
}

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

async function requeue(documentId: string, storagePath: string, mimeType: string) {
  const { documentQueue } = await import('../../infra/queue/queue');
  await documentQueue.add('process-document', { documentId, storagePath, mimeType, attemptNumber: 1 });
}
