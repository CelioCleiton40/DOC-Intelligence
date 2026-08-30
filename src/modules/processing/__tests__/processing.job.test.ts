/**
 * @fileoverview Testes unitários para o job de processamento de documentos.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Mock } from 'vitest';

vi.mock('../../../infra/database/client', () => ({
  default: {
    document: { update: vi.fn().mockResolvedValue({}) },
    processingResult: { upsert: vi.fn().mockResolvedValue({}) },
    processingAttempt: { create: vi.fn().mockResolvedValue({}) },
    $transaction: vi.fn(),
  },
}));

vi.mock('../../../infra/storage/local-storage.adapter', () => ({
  storageAdapter: { read: vi.fn().mockResolvedValue(Buffer.from('fake-file-content')) },
}));

vi.mock('../../ai/ai.factory', () => ({
  aiProvider: {
    providerName: 'stub',
    modelVersion: 'stub-v1.0',
    promptVersion: 'v1.0',
    analyzeDocument: vi.fn(),
  },
}));

vi.mock('../audit.service', () => ({
  recordAttempt: vi.fn().mockResolvedValue(undefined),
  markAsAIUnavailable: vi.fn().mockResolvedValue(undefined),
}));

import { processDocumentJob } from '../processing.job';
import { aiProvider } from '../../ai/ai.factory';
import prisma from '../../../infra/database/client';
import { recordAttempt } from '../audit.service';

const defaultPayload = {
  documentId: 'doc-test-id',
  storagePath: '2026/08/30/arquivo.jpg',
  mimeType: 'image/jpeg',
  attemptNumber: 1,
};

const highConfidenceResult = {
  documentType: 'RG' as const,
  extractedFields: { nome: 'João Silva', rg: '1.234.567' },
  suggestedFilename: 'RG_JOAO_SILVA_2026-08-30',
  confidenceScore: 0.92,
};

const lowConfidenceResult = { ...highConfidenceResult, confidenceScore: 0.55 };

describe('processDocumentJob', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (aiProvider.analyzeDocument as Mock).mockResolvedValue(highConfidenceResult);
  });

  it('score >= threshold → atualiza status para APPROVED', async () => {
    await processDocumentJob(defaultPayload);
    const updateCalls = (prisma.document.update as Mock).mock.calls;
    expect(updateCalls[updateCalls.length - 1][0].data.status).toBe('APPROVED');
  });

  it('score < threshold → atualiza status para UNDER_REVIEW', async () => {
    (aiProvider.analyzeDocument as Mock).mockResolvedValue(lowConfidenceResult);
    await processDocumentJob(defaultPayload);
    const updateCalls = (prisma.document.update as Mock).mock.calls;
    expect(updateCalls[updateCalls.length - 1][0].data.status).toBe('UNDER_REVIEW');
  });

  it('score alto → failure_reason é null no upsert', async () => {
    await processDocumentJob(defaultPayload);
    const upsertCall = (prisma.processingResult.upsert as Mock).mock.calls[0][0];
    expect(upsertCall.create.failureReason).toBeNull();
  });

  it('score baixo → failure_reason é LOW_CONFIDENCE', async () => {
    (aiProvider.analyzeDocument as Mock).mockResolvedValue(lowConfidenceResult);
    await processDocumentJob(defaultPayload);
    const upsertCall = (prisma.processingResult.upsert as Mock).mock.calls[0][0];
    expect(upsertCall.create.failureReason).toBe('LOW_CONFIDENCE');
  });

  it('grava confidence_threshold_used no resultado (rastreabilidade ADR-007)', async () => {
    await processDocumentJob(defaultPayload);
    const upsertCall = (prisma.processingResult.upsert as Mock).mock.calls[0][0];
    expect(typeof upsertCall.create.confidenceThresholdUsed).toBe('number');
  });

  it('registra tentativa bem-sucedida no audit log', async () => {
    await processDocumentJob(defaultPayload);
    expect(recordAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, documentId: 'doc-test-id' })
    );
  });

  it('falha do provider → re-lança o erro para o BullMQ retentar', async () => {
    (aiProvider.analyzeDocument as Mock).mockRejectedValue(new Error('Provider timeout'));
    await expect(processDocumentJob(defaultPayload)).rejects.toThrow('Provider timeout');
  });

  it('falha do provider → registra tentativa falhada no audit log', async () => {
    (aiProvider.analyzeDocument as Mock).mockRejectedValue(new Error('API Error'));
    await expect(processDocumentJob(defaultPayload)).rejects.toThrow();
    expect(recordAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, errorMessage: 'API Error' })
    );
  });

  it('define status PROCESSING antes de chamar o provider', async () => {
    const updateOrder: string[] = [];
    (prisma.document.update as Mock).mockImplementation((args) => {
      updateOrder.push(args.data.status);
      return Promise.resolve({});
    });

    await processDocumentJob(defaultPayload);
    expect(updateOrder[0]).toBe('PROCESSING');
  });
});

