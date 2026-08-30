import { Worker } from 'bullmq';
import { redisConnection, QUEUE_NAME } from '../../infra/queue/queue';
import { processDocumentJob, handleJobFailedAllAttempts } from './processing.job';
import logger from '../../shared/utils/logger';
import type { DocumentJobPayload } from '../../infra/queue/queue';

/**
 * Worker BullMQ que consome a fila de processamento de documentos.
 *
 * concurrency: controla quantos documentos são processados em paralelo.
 * Ajustável via WORKER_CONCURRENCY para o cenário de pico (fato e).
 *
 * Em pico (800 docs entre 9h–11h ≈ 6,7 docs/min):
 * - Com concorrência 5 e latência média 20s → ~15 docs/min de throughput
 * - Headroom suficiente, e novos workers podem ser adicionados horizontalmente.
 */
const worker = new Worker(
  QUEUE_NAME,
  async (job) => {
    const payload = job.data as DocumentJobPayload;
    // Injeta o número de tentativa atual (BullMQ gerencia o counter)
    payload.attemptNumber = job.attemptsMade + 1;
    await processDocumentJob(payload);
  },
  {
    connection: redisConnection,
    concurrency: parseInt(process.env.WORKER_CONCURRENCY ?? '5', 10),
  }
);

worker.on('completed', (job) => {
  logger.info({
    msg: 'Job concluído',
    jobId: job.id,
    documentId: job.data.documentId,
  });
});

worker.on('failed', (job, error) => {
  if (!job) return;
  const remainingAttempts =
    (job.opts.attempts ?? 3) - job.attemptsMade;

  logger.warn({
    msg: 'Job falhou',
    jobId: job.id,
    documentId: job.data.documentId,
    attemptsMade: job.attemptsMade,
    remainingAttempts,
    error: error.message,
  });
});

// Esgotou todas as tentativas — encaminha para revisão humana com AI_UNAVAILABLE
worker.on('failed', async (job, error) => {
  if (!job) return;
  const isLastAttempt = job.attemptsMade >= (job.opts.attempts ?? 3);
  if (isLastAttempt) {
    await handleJobFailedAllAttempts(
      job.data.documentId,
      error.message
    ).catch((err) => {
      logger.error({
        msg: 'Falha ao marcar documento como AI_UNAVAILABLE',
        documentId: job.data.documentId,
        error: err.message,
      });
    });
  }
});

worker.on('error', (error) => {
  logger.error({ msg: 'Erro no worker', error: error.message });
});

logger.info({
  msg: 'Worker iniciado',
  queue: QUEUE_NAME,
  concurrency: parseInt(process.env.WORKER_CONCURRENCY ?? '5', 10),
});

export default worker;
