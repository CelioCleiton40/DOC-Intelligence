/**
 * @fileoverview Testes unitários para o serviço de monitoramento da fila.
 *
 * Verifica a composição das métricas de saúde da fila para o endpoint
 * GET /monitoring/queue-health (fato e do enunciado — visibilidade nos picos).
 *
 * BullMQ e banco de dados são mockados.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Mock } from 'vitest';

// ─── Mocks ────────────────────────────────────────────────────────────────────

vi.mock('../../../infra/queue/queue', () => ({
  documentQueue: {
    getWaitingCount: vi.fn().mockResolvedValue(0),
    getActiveCount: vi.fn().mockResolvedValue(0),
  },
}));

vi.mock('../../../infra/database/client', () => ({
  default: {
    document: {
      findFirst: vi.fn().mockResolvedValue(null),
      count: vi.fn().mockResolvedValue(0),
    },
  },
}));

import { getQueueHealth } from '../monitoring.service';
import { documentQueue } from '../../../infra/queue/queue';
import prisma from '../../../infra/database/client';

// ─── Testes ───────────────────────────────────────────────────────────────────

describe('getQueueHealth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (documentQueue.getWaitingCount as Mock).mockResolvedValue(0);
    (documentQueue.getActiveCount as Mock).mockResolvedValue(0);
    (prisma.document.findFirst as Mock).mockResolvedValue(null);
    (prisma.document.count as Mock).mockResolvedValue(0);
  });

  it('retorna queueDepth como soma de waiting + active', async () => {
    (documentQueue.getWaitingCount as Mock).mockResolvedValue(30);
    (documentQueue.getActiveCount as Mock).mockResolvedValue(5);

    const result = await getQueueHealth();

    expect(result.queueDepth).toBe(35);
  });

  it('retorna workerCount igual ao número de jobs ativos', async () => {
    (documentQueue.getActiveCount as Mock).mockResolvedValue(3);

    const result = await getQueueHealth();

    expect(result.workerCount).toBe(3);
  });

  it('retorna oldestItemAgeSeconds como null quando fila está vazia', async () => {
    (prisma.document.findFirst as Mock).mockResolvedValue(null);

    const result = await getQueueHealth();

    expect(result.oldestItemAgeSeconds).toBeNull();
  });

  it('calcula oldestItemAgeSeconds corretamente a partir da data do documento', async () => {
    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
    (prisma.document.findFirst as Mock).mockResolvedValue({ createdAt: twoMinutesAgo });

    const result = await getQueueHealth();

    // Tolerância de ±2s para variação de tempo de execução do teste
    expect(result.oldestItemAgeSeconds).toBeGreaterThanOrEqual(118);
    expect(result.oldestItemAgeSeconds).toBeLessThanOrEqual(122);
  });

  it('retorna processingRate1h a partir da contagem do banco', async () => {
    (prisma.document.count as Mock).mockResolvedValue(87);

    const result = await getQueueHealth();

    expect(result.processingRate1h).toBe(87);
  });

  it('retorna zeros quando tudo está vazio (sistema ocioso)', async () => {
    const result = await getQueueHealth();

    expect(result.queueDepth).toBe(0);
    expect(result.workerCount).toBe(0);
    expect(result.processingRate1h).toBe(0);
    expect(result.oldestItemAgeSeconds).toBeNull();
  });
});
