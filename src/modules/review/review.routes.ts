/**
 * @fileoverview Rotas da fila de revisão humana com autenticação e RBAC.
 *
 * @module review/review.routes
 */

import type { FastifyInstance } from 'fastify';
import { getReviewQueueHandler, submitReviewHandler } from './review.controller';
import { authenticateJwt, requireRole } from '../../infra/security/auth.middleware';

export async function reviewRoutes(app: FastifyInstance): Promise<void> {
  // Apenas REVIEWER e ADMIN podem acessar a fila ou submeter revisões
  app.get(
    '/queue',
    { preHandler: [authenticateJwt, requireRole(['REVIEWER', 'ADMIN'])] },
    getReviewQueueHandler
  );

  app.patch(
    '/:documentId',
    { preHandler: [authenticateJwt, requireRole(['REVIEWER', 'ADMIN'])] },
    submitReviewHandler
  );
}
