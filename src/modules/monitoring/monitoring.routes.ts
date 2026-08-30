import type { FastifyInstance } from 'fastify';
import { getQueueHealthHandler } from './monitoring.controller';

/**
 * Rotas do módulo de monitoramento.
 *
 * GET /monitoring/queue-health — saúde da fila de processamento
 */
export async function monitoringRoutes(fastify: FastifyInstance) {
  fastify.get('/queue-health', getQueueHealthHandler);
}
