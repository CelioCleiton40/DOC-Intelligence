/**
 * @fileoverview Testes unitários para o DocumentsRepository.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Mock } from 'vitest';

vi.mock('../../../infra/database/client', () => ({
  default: {
    document: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
    },
    $transaction: vi.fn((promises) => Promise.all(promises)),
  },
}));

import { documentsRepository } from '../documents.repository';
import prisma from '../../../infra/database/client';

describe('DocumentsRepository', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('findByHash delega para prisma.document.findUnique', async () => {
    (prisma.document.findUnique as Mock).mockResolvedValue({ id: 'doc-1', sha256Hash: 'hash-abc' });

    const result = await documentsRepository.findByHash('hash-abc');
    expect(prisma.document.findUnique).toHaveBeenCalledWith({
      where: { sha256Hash: 'hash-abc' },
    });
    expect(result?.id).toBe('doc-1');
  });

  it('create aplica defaults de tenantId e createdById quando omitidos', async () => {
    (prisma.document.create as Mock).mockResolvedValue({ id: 'doc-created' });

    await documentsRepository.create({
      originalFilename: 'doc.jpg',
      sha256Hash: 'hash-123',
      mimeType: 'image/jpeg',
      fileSizeBytes: 1024,
      storagePath: '2026/08/30/doc.jpg',
    });

    expect(prisma.document.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        tenantId: 'default-tenant',
        createdById: 'system',
        status: 'UPLOADED',
      }),
    });
  });

  it('updateStatus atualiza o status do documento pelo ID', async () => {
    (prisma.document.update as Mock).mockResolvedValue({ id: 'doc-1', status: 'PROCESSED' });

    await documentsRepository.updateStatus('doc-1', 'PROCESSED');
    expect(prisma.document.update).toHaveBeenCalledWith({
      where: { id: 'doc-1' },
      data: { status: 'PROCESSED' },
    });
  });

  it('listDocuments constrói clausula where com tenantId, createdById e status', async () => {
    (prisma.document.findMany as Mock).mockResolvedValue([{ id: 'doc-1' }]);
    (prisma.document.count as Mock).mockResolvedValue(1);

    const result = await documentsRepository.listDocuments({
      tenantId: 'tenant-a',
      createdById: 'user-a',
      status: 'APPROVED',
      page: 2,
      limit: 10,
    });

    expect(prisma.document.findMany).toHaveBeenCalledWith({
      where: { tenantId: 'tenant-a', createdById: 'user-a', status: 'APPROVED' },
      include: { processingResult: true },
      orderBy: { createdAt: 'desc' },
      skip: 10,
      take: 10,
    });
    expect(result.total).toBe(1);
  });
});
