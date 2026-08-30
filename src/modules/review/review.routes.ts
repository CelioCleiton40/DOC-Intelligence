import type { FastifyInstance } from 'fastify';
import {
  getReviewQueueHandler,
  submitReviewHandler,
} from './review.controller';

/**
 * Rotas do módulo de revisão humana.
 *
 * GET   /review/queue            — lista documentos disponíveis para revisão
 * PATCH /review/:documentId      — submete decisão de revisão
 */
export async function reviewRoutes(fastify: FastifyInstance) {
  fastify.get('/queue', getReviewQueueHandler);
  fastify.patch('/:documentId', submitReviewHandler);
}
