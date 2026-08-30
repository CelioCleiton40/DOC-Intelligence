import { Queue } from 'bullmq';
import IORedis from 'ioredis';
import logger from '../../shared/utils/logger';

/**
 * Conexão Redis compartilhada entre Queue e Worker.
 *
 * enableOfflineQueue: false — falha imediata em vez de acumular comandos
 * quando Redis está indisponível. Preferível a acumular silenciosamente.
 *
 * maxRetriesPerRequest: null — necessário para compatibilidade com BullMQ.
 */
export const redisConnection = new IORedis(
  process.env.REDIS_URL ?? 'redis://localhost:6379',
  {
    maxRetriesPerRequest: null,
    enableOfflineQueue: false,
  }
);

redisConnection.on('connect', () => {
  logger.info({ msg: 'Redis conectado' });
});

redisConnection.on('error', (err) => {
  logger.error({ msg: 'Erro na conexão Redis', error: err.message });
});

export const QUEUE_NAME = 'document-processing';

/**
 * Fila de processamento de documentos.
 *
 * defaultJobOptions configura o comportamento de retry (fato a do enunciado):
 * - attempts: máximo de tentativas (configurável via env)
 * - backoff: exponencial com jitter para não sobrecarregar o provider em falha
 */
export const documentQueue = new Queue(QUEUE_NAME, {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: parseInt(process.env.PROCESSING_MAX_ATTEMPTS ?? '3', 10),
    backoff: {
      type: 'exponential',
      delay: 2000, // 2s, 4s, 8s
    },
    removeOnComplete: {
      age: 24 * 3600, // mantém jobs concluídos por 24h para consulta
      count: 1000,
    },
    removeOnFail: {
      age: 7 * 24 * 3600, // mantém jobs falhos por 7 dias para auditoria
    },
  },
});

export interface DocumentJobPayload {
  documentId: string;
  storagePath: string;
  mimeType: string;
  attemptNumber: number;
}
