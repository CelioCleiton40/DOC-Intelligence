import type { FastifyRequest, FastifyReply } from 'fastify';
import * as reviewService from './review.service';
import { ReviewSubmitSchema } from './review.service';
import { AppError } from '../../shared/errors/app.error';
import logger from '../../shared/utils/logger';

export async function getReviewQueueHandler(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const query = request.query as { limit?: string; reviewerId?: string };
  const limit = Math.min(parseInt(query.limit ?? '10', 10), 50);
  const reviewerId = query.reviewerId ?? 'anonymous';

  try {
    const items = await reviewService.getReviewQueue({ limit, reviewerId });
    return reply.status(200).send({ data: items, count: items.length });
  } catch (error) {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        error: error.code,
        message: error.message,
      });
    }
    logger.error({ msg: 'Erro ao buscar fila de revisão', error: String(error) });
    return reply.status(500).send({ error: 'INTERNAL_ERROR', message: 'Erro interno' });
  }
}

export async function submitReviewHandler(
  request: FastifyRequest<{ Params: { documentId: string } }>,
  reply: FastifyReply
) {
  const parsed = ReviewSubmitSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({
      error: 'VALIDATION_ERROR',
      message: parsed.error.errors[0]?.message,
    });
  }

  try {
    await reviewService.submitReview(request.params.documentId, parsed.data);
    return reply.status(200).send({ message: 'Revisão submetida com sucesso' });
  } catch (error) {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        error: error.code,
        message: error.message,
      });
    }
    logger.error({ msg: 'Erro ao submeter revisão', error: String(error) });
    return reply.status(500).send({ error: 'INTERNAL_ERROR', message: 'Erro interno' });
  }
}
