/**
 * @fileoverview Testes unitários para o repository de revisão humana.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Mock } from 'vitest';

vi.mock('../../../infra/database/client', () => {
  const tx = {
    processingResult: { update: vi.fn().mockResolvedValue(undefined) },
    reviewAction_: { create: vi.fn().mockResolvedValue(undefined) },
    document: { update: vi.fn().mockResolvedValue(undefined) },
  };

  return {
    default: {
      $queryRaw: vi.fn(),
      document: { findMany: vi.fn() },
      $transaction: vi.fn((callback) => callback(tx)),
      _tx: tx,
    },
  };
});

import { fetchReviewQueue, persistReviewAction } from '../review.repository';
import prisma from '../../../infra/database/client';

describe('Review Repository', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('fetchReviewQueue', () => {
    it('retorna array vazio quando nenhuma linha é retornada pelo $queryRaw', async () => {
      (prisma.$queryRaw as Mock).mockResolvedValue([]);
      const results = await fetchReviewQueue(10);

      expect(results).toEqual([]);
      expect(prisma.document.findMany).not.toHaveBeenCalled();
    });

    it('retorna itens formatados como DTO quando linhas são encontradas', async () => {
      (prisma.$queryRaw as Mock).mockResolvedValue([{ id: 'doc-1' }]);
      (prisma.document.findMany as Mock).mockResolvedValue([
        {
          id: 'doc-1',
          originalFilename: 'rg.jpg',
          mimeType: 'image/jpeg',
          status: 'UNDER_REVIEW',
          storagePath: '2026/08/30/rg.jpg',
          createdAt: new Date('2026-08-30T10:00:00Z'),
          processingResult: {
            failureReason: 'LOW_CONFIDENCE',
            confidenceScore: 0.65,
            documentType: 'RG',
            extractedFields: { nome: 'João' },
            suggestedFilename: 'RG_JOAO_2026-08-30',
          },
        },
      ]);

      const results = await fetchReviewQueue(5);

      expect(results).toHaveLength(1);
      expect(results[0].documentId).toBe('doc-1');
      expect(results[0].confidenceScore).toBe(0.65);
      expect(results[0].failureReason).toBe('LOW_CONFIDENCE');
    });
  });

  describe('persistReviewAction', () => {
    it('executa transação criando reviewAction e atualizando status do documento', async () => {
      const tx = (prisma as any)._tx;

      await persistReviewAction({
        documentId: 'doc-1',
        reviewerId: 'rev-01',
        action: 'APPROVED',
        newStatus: 'APPROVED',
        notes: 'Documento legível',
      });

      expect(tx.reviewAction_.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          documentId: 'doc-1',
          reviewerId: 'rev-01',
          action: 'APPROVED',
          notes: 'Documento legível',
        }),
      });

      expect(tx.document.update).toHaveBeenCalledWith({
        where: { id: 'doc-1' },
        data: { status: 'APPROVED' },
      });
    });

    it('atualiza processingResult quando correctedFields são fornecidos', async () => {
      const tx = (prisma as any)._tx;

      await persistReviewAction({
        documentId: 'doc-1',
        reviewerId: 'rev-01',
        action: 'APPROVED',
        correctedFields: { nome: 'Nome Corrigido' },
        newStatus: 'APPROVED',
      });

      expect(tx.processingResult.update).toHaveBeenCalledWith({
        where: { documentId: 'doc-1' },
        data: { extractedFields: { nome: 'Nome Corrigido' } },
      });
    });
  });
});
