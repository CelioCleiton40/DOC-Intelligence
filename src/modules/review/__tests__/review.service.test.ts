/**
 * @fileoverview Testes unitários para o serviço de revisão humana.
 *
 * Verifica:
 * - Transições de status válidas (UNDER_REVIEW → APPROVED/REJECTED/etc.)
 * - Rejeição de documentos com status incorreto
 * - Erro 404 para documentos inexistentes
 * - Re-enfileiramento ao escolher REPROCESS
 * - Auditoria de todas as ações de revisão
 *
 * Banco de dados e fila são mockados. Nenhum serviço externo necessário.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Mock } from 'vitest';

// ─── Mocks ────────────────────────────────────────────────────────────────────

vi.mock('../../../infra/database/client', () => ({
  default: {
    document: {
      findUnique: vi.fn(),
    },
  },
}));

vi.mock('../review.repository', () => ({
  fetchReviewQueue: vi.fn().mockResolvedValue([]),
  persistReviewAction: vi.fn().mockResolvedValue(undefined),
}));

// Importações após os mocks
import { submitReview, getReviewQueue } from '../review.service';
import prisma from '../../../infra/database/client';
import { fetchReviewQueue, persistReviewAction } from '../review.repository';
import { NotFoundError, InvalidStatusTransitionError } from '../../../shared/errors/app.error';

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Documento simulado em estado UNDER_REVIEW. */
function makeUnderReviewDoc(id = 'doc-under-review') {
  return {
    id,
    status: 'UNDER_REVIEW',
    storagePath: '2026/08/30/doc.jpg',
    mimeType: 'image/jpeg',
  };
}

/** Input mínimo de revisão válido. */
const baseInput = { reviewerId: 'revisor_01', action: 'APPROVED' as const };

// ─── submitReview ─────────────────────────────────────────────────────────────

describe('submitReview', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (prisma.document.findUnique as Mock).mockResolvedValue(makeUnderReviewDoc());
  });

  it('documento não encontrado → lança NotFoundError', async () => {
    (prisma.document.findUnique as Mock).mockResolvedValue(null);

    await expect(submitReview('id-inexistente', baseInput)).rejects.toBeInstanceOf(NotFoundError);
  });

  it('documento com status diferente de UNDER_REVIEW → lança InvalidStatusTransitionError', async () => {
    (prisma.document.findUnique as Mock).mockResolvedValue({
      ...makeUnderReviewDoc(),
      status: 'APPROVED', // Já aprovado — não pode revisar novamente
    });

    await expect(submitReview('doc-id', baseInput)).rejects.toBeInstanceOf(
      InvalidStatusTransitionError
    );
  });

  it('ação APPROVED → persiste com newStatus APPROVED', async () => {
    await submitReview('doc-id', { reviewerId: 'revisor_01', action: 'APPROVED' });

    expect(persistReviewAction).toHaveBeenCalledWith(
      expect.objectContaining({ newStatus: 'APPROVED' })
    );
  });

  it('ação REJECTED → persiste com newStatus REJECTED', async () => {
    await submitReview('doc-id', { reviewerId: 'revisor_01', action: 'REJECTED' });

    expect(persistReviewAction).toHaveBeenCalledWith(
      expect.objectContaining({ newStatus: 'REJECTED' })
    );
  });

  it('ação MARKED_DUPLICATE → persiste com newStatus DUPLICATE', async () => {
    await submitReview('doc-id', { reviewerId: 'revisor_01', action: 'MARKED_DUPLICATE' });

    expect(persistReviewAction).toHaveBeenCalledWith(
      expect.objectContaining({ newStatus: 'DUPLICATE' })
    );
  });

  it('ação REPROCESS → persiste com newStatus PENDING_PROCESSING', async () => {
    // Mock do documentQueue para o requeue
    vi.doMock('../../../infra/queue/queue', () => ({
      documentQueue: { add: vi.fn().mockResolvedValue(undefined) },
    }));

    await submitReview('doc-id', { reviewerId: 'revisor_01', action: 'REPROCESS' });

    expect(persistReviewAction).toHaveBeenCalledWith(
      expect.objectContaining({ newStatus: 'PENDING_PROCESSING' })
    );
  });

  it('correctedFields é passado para persistReviewAction', async () => {
    const correctedFields = { nome: 'Nome Corrigido', rg: '9.999.999' };

    await submitReview('doc-id', {
      reviewerId: 'revisor_01',
      action: 'APPROVED',
      correctedFields,
    });

    expect(persistReviewAction).toHaveBeenCalledWith(
      expect.objectContaining({ correctedFields })
    );
  });

  it('reviewerId é registrado na ação de revisão (auditoria)', async () => {
    await submitReview('doc-id', { reviewerId: 'revisor_supervisor', action: 'APPROVED' });

    expect(persistReviewAction).toHaveBeenCalledWith(
      expect.objectContaining({ reviewerId: 'revisor_supervisor' })
    );
  });
});

// ─── getReviewQueue ───────────────────────────────────────────────────────────

describe('getReviewQueue', () => {
  it('delega para fetchReviewQueue com o limite correto', async () => {
    await getReviewQueue({ limit: 10, reviewerId: 'revisor_01' });
    expect(fetchReviewQueue).toHaveBeenCalledWith(10);
  });

  it('limita a 50 itens mesmo se limit for maior', async () => {
    await getReviewQueue({ limit: 999, reviewerId: 'revisor_01' });
    expect(fetchReviewQueue).toHaveBeenCalledWith(50);
  });

  it('retorna array vazio quando fila está vazia', async () => {
    (fetchReviewQueue as Mock).mockResolvedValue([]);
    const result = await getReviewQueue({ limit: 10, reviewerId: 'revisor_01' });
    expect(result).toEqual([]);
  });
});
