/**
 * @fileoverview Rotas de monitoramento operacional com acesso restrito a ADMIN.
 *
 * @module monitoring/monitoring.routes
 */

import type { FastifyInstance } from 'fastify';
import { getQueueHealthHandler } from './monitoring.controller';
import { authenticateJwt, requireRole } from '../../infra/security/auth.middleware';

export async function monitoringRoutes(app: FastifyInstance): Promise<void> {
  // Apenas ADMIN pode consultar métricas operacionais
  app.get(
    '/queue-health',
    { preHandler: [authenticateJwt, requireRole(['ADMIN'])] },
    getQueueHealthHandler
  );
}
