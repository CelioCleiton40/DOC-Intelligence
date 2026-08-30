import { documentQueue } from '../../infra/queue/queue';
import type { QueueHealthDTO } from '../../shared/types';
import logger from '../../shared/utils/logger';
import prisma from '../../infra/database/client';

/**
 * Métricas básicas da fila para visibilidade operacional nos picos.
 *
 * O endpoint GET /monitoring/queue-health retorna dados suficientes para
 * detectar acúmulo anormal durante as janelas de pico (9h–11h, fato e).
 *
 * Métricas disponíveis:
 * - queueDepth: total de jobs aguardando + ativos
 * - oldestItemAgeSeconds: idade do documento PENDING_PROCESSING mais antigo
 * - processingRate1h: documentos APPROVED ou UNDER_REVIEW na última hora
 * - workerCount: workers ativos estimados (via BullMQ metrics)
 */
export async function getQueueHealth(): Promise<QueueHealthDTO> {
  const [waiting, active, counts] = await Promise.all([
    documentQueue.getWaitingCount(),
    documentQueue.getActiveCount(),
    // Documento pendente mais antigo
    prisma.document.findFirst({
      where: { status: { in: ['PENDING_PROCESSING', 'PROCESSING'] } },
      orderBy: { createdAt: 'asc' },
      select: { createdAt: true },
    }),
  ]);

  // Taxa de processamento na última hora
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const processedLastHour = await prisma.document.count({
    where: {
      status: { in: ['APPROVED', 'UNDER_REVIEW', 'REJECTED'] },
      updatedAt: { gte: oneHourAgo },
    },
  });

  const oldestItemAgeSeconds = counts
    ? Math.round((Date.now() - counts.createdAt.getTime()) / 1000)
    : null;

  logger.debug({
    msg: 'Queue health consultado',
    queueDepth: waiting + active,
    oldestItemAgeSeconds,
    processingRate1h: processedLastHour,
  });

  return {
    queueDepth: waiting + active,
    oldestItemAgeSeconds,
    processingRate1h: processedLastHour,
    workerCount: active,
  };
}
