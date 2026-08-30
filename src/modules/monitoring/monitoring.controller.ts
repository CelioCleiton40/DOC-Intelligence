import type { FastifyRequest, FastifyReply } from 'fastify';
import { getQueueHealth } from './monitoring.service';
import logger from '../../shared/utils/logger';

export async function getQueueHealthHandler(
  _request: FastifyRequest,
  reply: FastifyReply
) {
  try {
    const health = await getQueueHealth();
    return reply.status(200).send(health);
  } catch (error) {
    logger.error({ msg: 'Erro ao buscar saúde da fila', error: String(error) });
    return reply.status(500).send({ error: 'INTERNAL_ERROR', message: 'Erro interno' });
  }
}
