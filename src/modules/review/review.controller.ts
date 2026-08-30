/**
 * @fileoverview Controller da fila de revisão humana.
 *
 * @module review/review.controller
 */

import type { FastifyRequest, FastifyReply } from 'fastify';
import * as reviewService from './review.service';
import { ReviewSubmitSchema } from './review.service';
import { AppError } from '../../shared/errors/app.error';
import logger from '../../shared/utils/logger';

export async function getReviewQueueHandler(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const query = request.query as { limit?: string };
  const limit = Math.min(parseInt(query.limit ?? '10', 10), 50);

  try {
    const items = await reviewService.getReviewQueue({ limit, user: request.user });
    return reply.status(200).send({ data: items, count: items.length });
  } catch (error) {
    return handleError(error, reply, 'Erro ao buscar fila de revisão');
  }
}

export async function submitReviewHandler(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const params = request.params as { documentId: string };
  const parsed = ReviewSubmitSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({
      error: 'VALIDATION_ERROR',
      message: parsed.error.errors[0]?.message,
    });
  }

  try {
    await reviewService.submitReview(params.documentId, parsed.data, request.user);
    return reply.status(200).send({ message: 'Revisão submetida com sucesso' });
  } catch (error) {
    return handleError(error, reply, 'Erro ao submeter revisão');
  }
}

function handleError(error: unknown, reply: FastifyReply, logMsg: string) {
  if (error instanceof AppError) {
    return reply.status(error.statusCode).send({
      error: error.code,
      message: error.message,
    });
  }
  logger.error({ msg: logMsg, error: String(error) });
  return reply.status(500).send({ error: 'INTERNAL_ERROR', message: 'Erro interno' });
}
