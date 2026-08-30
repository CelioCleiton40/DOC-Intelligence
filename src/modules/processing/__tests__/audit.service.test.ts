/**
 * @fileoverview Testes unitários para o serviço de auditoria de processamento.
 *
 * Cobre as duas funções públicas do módulo:
 * - `recordAttempt`: registra tentativas com sucesso ou falha
 * - `markAsAIUnavailable`: marca documento como inacessível após esgotar retries
 *
 * Banco de dados mockado — nenhuma conexão externa necessária.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Mock } from 'vitest';

// ─── Mocks ────────────────────────────────────────────────────────────────────

vi.mock('../../../infra/database/client', () => ({
  default: {
    processingAttempt: { create: vi.fn().mockResolvedValue({}) },
    processingResult: { upsert: vi.fn().mockResolvedValue({}) },
    document: { update: vi.fn().mockResolvedValue({}) },
    $transaction: vi.fn(async (ops: unknown[]) => Promise.all(ops)),
  },
}));

import { recordAttempt, markAsAIUnavailable } from '../audit.service';
import prisma from '../../../infra/database/client';

// ─── recordAttempt ────────────────────────────────────────────────────────────

describe('recordAttempt', () => {
  beforeEach(() => vi.clearAllMocks());

  it('cria registro de tentativa bem-sucedida com status SUCCESS', async () => {
    await recordAttempt({ documentId: 'doc-1', attemptNumber: 1, success: true, durationMs: 1500 });

    expect(prisma.processingAttempt.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'SUCCESS', documentId: 'doc-1' }) })
    );
  });

  it('cria registro de tentativa falhada com status FAILED e errorMessage', async () => {
    await recordAttempt({
      documentId: 'doc-2',
      attemptNumber: 2,
      success: false,
      durationMs: 3000,
      errorMessage: 'Timeout do provider',
    });

    expect(prisma.processingAttempt.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'FAILED',
          errorMessage: 'Timeout do provider',
          attemptNumber: 2,
        }),
      })
    );
  });

  it('registra durationMs corretamente', async () => {
    await recordAttempt({ documentId: 'doc-3', attemptNumber: 1, success: true, durationMs: 4200 });

    const call = (prisma.processingAttempt.create as Mock).mock.calls[0][0];
    expect(call.data.durationMs).toBe(4200);
  });

  it('não lança erro se o banco falhar — falha silenciosa para não bloquear fluxo', async () => {
    (prisma.processingAttempt.create as Mock).mockRejectedValueOnce(new Error('DB error'));

    // Não deve lançar — auditoria não pode derrubar o fluxo principal
    await expect(
      recordAttempt({ documentId: 'doc-err', attemptNumber: 1, success: true, durationMs: 100 })
    ).resolves.not.toThrow();
  });
});

// ─── markAsAIUnavailable ──────────────────────────────────────────────────────

describe('markAsAIUnavailable', () => {
  beforeEach(() => vi.clearAllMocks());

  it('executa em transação (atomicidade entre upsert e update)', async () => {
    await markAsAIUnavailable('doc-timeout', 'Provider não respondeu após 45s');
    expect(prisma.$transaction).toHaveBeenCalledOnce();
  });

  it('grava failure_reason AI_UNAVAILABLE no processing_result', async () => {
    await markAsAIUnavailable('doc-timeout', 'Erro de rede');

    const txArgs = (prisma.$transaction as Mock).mock.calls[0][0] as unknown[];
    // Verifica que o upsert foi chamado (primeiro elemento da transação)
    expect(prisma.processingResult.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { documentId: 'doc-timeout' },
        create: expect.objectContaining({ failureReason: 'AI_UNAVAILABLE' }),
        update: expect.objectContaining({ failureReason: 'AI_UNAVAILABLE' }),
      })
    );
  });

  it('atualiza status do documento para UNDER_REVIEW', async () => {
    await markAsAIUnavailable('doc-timeout', 'Erro');

    expect(prisma.document.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: 'UNDER_REVIEW' } })
    );
  });
});
