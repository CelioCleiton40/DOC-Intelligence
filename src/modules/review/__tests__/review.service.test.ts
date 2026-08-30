/**
 * @fileoverview Testes unitários para o serviço de revisão humana.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Mock } from 'vitest';

vi.mock('../../../infra/database/client', () => ({
  default: {
    document: { findUnique: vi.fn() },
  },
}));

vi.mock('../review.repository', () => ({
  fetchReviewQueue: vi.fn().mockResolvedValue([]),
  persistReviewAction: vi.fn().mockResolvedValue(undefined),
}));

import { submitReview, getReviewQueue } from '../review.service';
import prisma from '../../../infra/database/client';
import { fetchReviewQueue, persistReviewAction } from '../review.repository';
import { NotFoundError, InvalidStatusTransitionError } from '../../../shared/errors/app.error';

function makeUnderReviewDoc(id = 'doc-under-review') {
  return { id, status: 'UNDER_REVIEW', storagePath: '2026/08/30/doc.jpg', mimeType: 'image/jpeg' };
}

const baseInput = { action: 'APPROVED' as const };
const mockUser = { sub: 'revisor_01', role: 'REVIEWER' as const, tenantId: 'tenant-alpha' };

describe('submitReview', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (prisma.document.findUnique as Mock).mockResolvedValue(makeUnderReviewDoc());
  });

  it('documento não encontrado → lança NotFoundError', async () => {
    (prisma.document.findUnique as Mock).mockResolvedValue(null);
    await expect(submitReview('id-inexistente', baseInput, mockUser)).rejects.toBeInstanceOf(NotFoundError);
  });

  it('documento com status diferente de UNDER_REVIEW → lança InvalidStatusTransitionError', async () => {
    (prisma.document.findUnique as Mock).mockResolvedValue({
      ...makeUnderReviewDoc(),
      status: 'APPROVED',
    });
    await expect(submitReview('doc-id', baseInput, mockUser)).rejects.toBeInstanceOf(InvalidStatusTransitionError);
  });

  it('ação APPROVED → persiste com newStatus APPROVED', async () => {
    await submitReview('doc-id', { action: 'APPROVED' }, mockUser);
    expect(persistReviewAction).toHaveBeenCalledWith(expect.objectContaining({ newStatus: 'APPROVED' }));
  });

  it('ação REJECTED → persiste com newStatus REJECTED', async () => {
    await submitReview('doc-id', { action: 'REJECTED' }, mockUser);
    expect(persistReviewAction).toHaveBeenCalledWith(expect.objectContaining({ newStatus: 'REJECTED' }));
  });

  it('ação MARKED_DUPLICATE → persiste com newStatus DUPLICATE', async () => {
    await submitReview('doc-id', { action: 'MARKED_DUPLICATE' }, mockUser);
    expect(persistReviewAction).toHaveBeenCalledWith(expect.objectContaining({ newStatus: 'DUPLICATE' }));
  });

  it('ação REPROCESS → persiste com newStatus PENDING_PROCESSING', async () => {
    vi.doMock('../../../infra/queue/queue', () => ({
      documentQueue: { add: vi.fn().mockResolvedValue(undefined) },
    }));
    await submitReview('doc-id', { action: 'REPROCESS' }, mockUser);
    expect(persistReviewAction).toHaveBeenCalledWith(expect.objectContaining({ newStatus: 'PENDING_PROCESSING' }));
  });

  it('correctedFields é passado para persistReviewAction', async () => {
    const correctedFields = { nome: 'Nome Corrigido', rg: '9.999.999' };
    await submitReview('doc-id', { action: 'APPROVED', correctedFields }, mockUser);
    expect(persistReviewAction).toHaveBeenCalledWith(expect.objectContaining({ correctedFields }));
  });

  it('reviewerId do usuário autenticado é registrado na auditoria', async () => {
    const supervisorUser = { sub: 'revisor_supervisor', role: 'REVIEWER' as const, tenantId: 'tenant-alpha' };
    await submitReview('doc-id', { action: 'APPROVED' }, supervisorUser);
    expect(persistReviewAction).toHaveBeenCalledWith(expect.objectContaining({ reviewerId: 'revisor_supervisor' }));
  });
});

describe('getReviewQueue', () => {
  it('delega para fetchReviewQueue com o limite correto', async () => {
    await getReviewQueue({ limit: 10, user: mockUser });
    expect(fetchReviewQueue).toHaveBeenCalledWith(10);
  });

  it('limita a 50 itens mesmo se limit for maior', async () => {
    await getReviewQueue({ limit: 999, user: mockUser });
    expect(fetchReviewQueue).toHaveBeenCalledWith(50);
  });

  it('retorna array vazio quando fila está vazia', async () => {
    (fetchReviewQueue as Mock).mockResolvedValue([]);
    const result = await getReviewQueue({ limit: 10, user: mockUser });
    expect(result).toEqual([]);
  });
});
