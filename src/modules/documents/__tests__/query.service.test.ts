/**
 * @fileoverview Testes unitários para o serviço de consulta de documentos.
 *
 * Cobre as funções de leitura: `getDocumentById` e `listDocuments`.
 * Repository mockado — sem banco real.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Mock } from 'vitest';

// ─── Mocks ────────────────────────────────────────────────────────────────────

vi.mock('../documents.repository', () => ({
  documentsRepository: {
    findById: vi.fn(),
    listDocuments: vi.fn(),
  },
}));

import { getDocumentById, listDocuments } from '../query.service';
import { documentsRepository } from '../documents.repository';
import { NotFoundError } from '../../../shared/errors/app.error';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeDocumentRecord(overrides = {}) {
  return {
    id: 'doc-uuid',
    originalFilename: 'rg.jpg',
    mimeType: 'image/jpeg',
    fileSizeBytes: 102400,
    status: 'APPROVED',
    storagePath: '2026/08/30/rg.jpg',
    createdAt: new Date('2026-08-30T12:00:00Z'),
    updatedAt: new Date('2026-08-30T12:01:00Z'),
    processingResult: null,
    ...overrides,
  };
}

// ─── getDocumentById ──────────────────────────────────────────────────────────

describe('getDocumentById', () => {
  beforeEach(() => vi.clearAllMocks());

  it('retorna DTO do documento quando encontrado', async () => {
    (documentsRepository.findById as Mock).mockResolvedValue(makeDocumentRecord());

    const result = await getDocumentById('doc-uuid');

    expect(result.id).toBe('doc-uuid');
    expect(result.status).toBe('APPROVED');
    expect(result.originalFilename).toBe('rg.jpg');
  });

  it('lança NotFoundError quando documento não existe', async () => {
    (documentsRepository.findById as Mock).mockResolvedValue(null);

    await expect(getDocumentById('id-inexistente')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('não expõe storagePath no DTO (campo interno)', async () => {
    (documentsRepository.findById as Mock).mockResolvedValue(makeDocumentRecord());

    const result = await getDocumentById('doc-uuid');

    expect(result).not.toHaveProperty('storagePath');
  });

  it('inclui processingResult quando disponível', async () => {
    const docWithResult = makeDocumentRecord({
      processingResult: {
        documentType: 'RG',
        extractedFields: { nome: 'João' },
        suggestedFilename: 'RG_JOAO_2026-08-30',
        confidenceScore: 0.92,
        confidenceThresholdUsed: 0.80,
        failureReason: null,
        aiProvider: 'stub',
        aiModelVersion: 'stub-v1.0',
        promptVersion: 'v1.0',
        createdAt: new Date('2026-08-30T12:01:00Z'),
      },
    });
    (documentsRepository.findById as Mock).mockResolvedValue(docWithResult);

    const result = await getDocumentById('doc-uuid');

    expect(result.processingResult?.documentType).toBe('RG');
    expect(result.processingResult?.confidenceScore).toBe(0.92);
  });

  it('retorna null em processingResult quando não processado ainda', async () => {
    (documentsRepository.findById as Mock).mockResolvedValue(
      makeDocumentRecord({ status: 'PENDING_PROCESSING', processingResult: null })
    );

    const result = await getDocumentById('doc-uuid');
    expect(result.processingResult).toBeNull();
  });
});

// ─── listDocuments ────────────────────────────────────────────────────────────

describe('listDocuments', () => {
  beforeEach(() => vi.clearAllMocks());

  it('retorna lista paginada com metadados de paginação', async () => {
    (documentsRepository.listDocuments as Mock).mockResolvedValue({
      data: [makeDocumentRecord()],
      total: 1,
    });

    const result = await listDocuments({ status: undefined, page: 1, limit: 20 });

    expect(result.data).toHaveLength(1);
    expect(result.pagination.total).toBe(1);
    expect(result.pagination.totalPages).toBe(1);
  });

  it('calcula totalPages corretamente', async () => {
    (documentsRepository.listDocuments as Mock).mockResolvedValue({
      data: Array(20).fill(makeDocumentRecord()),
      total: 45,
    });

    const result = await listDocuments({ status: undefined, page: 1, limit: 20 });

    expect(result.pagination.totalPages).toBe(3); // ceil(45/20)
  });

  it('retorna lista vazia quando não há documentos', async () => {
    (documentsRepository.listDocuments as Mock).mockResolvedValue({ data: [], total: 0 });

    const result = await listDocuments({ status: undefined, page: 1, limit: 20 });

    expect(result.data).toHaveLength(0);
    expect(result.pagination.total).toBe(0);
  });
});
