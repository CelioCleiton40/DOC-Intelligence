/**
 * @fileoverview Testes unitários para o serviço de upload de documentos.
 *
 * Verifica o fluxo completo de upload: validação → deduplicação → persistência
 * → enfileiramento. Banco de dados, storage e fila são mockados — nenhum
 * serviço externo precisa estar rodando.
 *
 * Ponto mais crítico: a deduplicação por hash (ADR-004) — garantir que
 * arquivos idênticos não geram processamento duplicado.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Mock } from 'vitest';

// ─── Mocks de dependências externas ──────────────────────────────────────────

vi.mock('../../../infra/storage/local-storage.adapter', () => ({
  storageAdapter: {
    save: vi.fn().mockResolvedValue('2026/08/30/arquivo-uuid.jpg'),
    read: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('../../../infra/queue/queue', () => ({
  documentQueue: { add: vi.fn().mockResolvedValue(undefined) },
}));

vi.mock('../documents.repository', () => ({
  documentsRepository: {
    findByHash: vi.fn(),
    create: vi.fn(),
    updateStatus: vi.fn(),
  },
}));

// Importações após os mocks
import { processUploadBatch } from '../upload.service';
import { documentsRepository } from '../documents.repository';
import { documentQueue } from '../../../infra/queue/queue';

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Cria um arquivo simulado com conteúdo único e magic bytes autênticos. */
function makeFile(name = 'doc.jpg', content = 'conteudo-unico', mime = 'image/jpeg') {
  const prefix = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
  return { filename: name, mimetype: mime, buffer: Buffer.concat([prefix, Buffer.from(content)]) };
}

/** Documento Prisma mínimo para uso nos mocks. */
function makeDocument(id = 'uuid-doc-1') {
  return { id, status: 'UPLOADED', storagePath: '2026/08/30/x.jpg', mimeType: 'image/jpeg' };
}

// ─── Testes ───────────────────────────────────────────────────────────────────

describe('processUploadBatch', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Estado padrão: nenhum documento existente (sem duplicata)
    (documentsRepository.findByHash as Mock).mockResolvedValue(null);
    (documentsRepository.create as Mock).mockResolvedValue(makeDocument());
    (documentsRepository.updateStatus as Mock).mockResolvedValue(undefined);
  });

  it('retorna batchId no formato correto', async () => {
    const { batchId } = await processUploadBatch([makeFile()]);
    expect(batchId).toMatch(/^batch_[a-f0-9]{8}$/);
  });

  it('arquivo novo → status PENDING_PROCESSING e enfileira job', async () => {
    const { documents } = await processUploadBatch([makeFile()]);

    expect(documents[0].status).toBe('PENDING_PROCESSING');
    expect(documents[0].duplicate).toBe(false);
    expect(documentQueue.add).toHaveBeenCalledOnce();
  });

  it('arquivo duplicado → retorna DUPLICATE sem criar documento nem enfileirar', async () => {
    // Simula hash já existente no banco (fato c do enunciado)
    (documentsRepository.findByHash as Mock).mockResolvedValue(makeDocument('original-id'));

    const { documents } = await processUploadBatch([makeFile()]);

    expect(documents[0].status).toBe('DUPLICATE');
    expect(documents[0].duplicate).toBe(true);
    expect(documents[0].originalDocumentId).toBe('original-id');
    expect(documentsRepository.create).not.toHaveBeenCalled();
    expect(documentQueue.add).not.toHaveBeenCalled();
  });

  it('arquivo com MIME inválido → lança InvalidFileError', async () => {
    const arquivoInvalido = makeFile('malware.exe', 'conteudo', 'application/x-executable');

    await expect(processUploadBatch([arquivoInvalido])).rejects.toMatchObject({
      code: 'INVALID_FILE',
    });
  });

  it('batch com dois arquivos idênticos → segundo é DUPLICATE', async () => {
    // Primeira chamada: sem duplicata; Segunda: encontra o documento recém-criado
    (documentsRepository.findByHash as Mock)
      .mockResolvedValueOnce(null)           // primeiro arquivo: novo
      .mockResolvedValueOnce(makeDocument()); // segundo arquivo: duplicata

    const conteudoIdentico = 'mesmo-conteudo';
    const { documents } = await processUploadBatch([
      makeFile('doc1.jpg', conteudoIdentico),
      makeFile('doc2.jpg', conteudoIdentico),
    ]);

    expect(documents[0].status).toBe('PENDING_PROCESSING');
    expect(documents[1].status).toBe('DUPLICATE');
  });

  it('batch com dois arquivos distintos → ambos processados', async () => {
    (documentsRepository.findByHash as Mock).mockResolvedValue(null);
    (documentsRepository.create as Mock)
      .mockResolvedValueOnce(makeDocument('id-1'))
      .mockResolvedValueOnce(makeDocument('id-2'));

    const { documents } = await processUploadBatch([
      makeFile('doc1.jpg', 'conteudo-a'),
      makeFile('doc2.jpg', 'conteudo-b'),
    ]);

    expect(documents).toHaveLength(2);
    expect(documents.every((d) => d.status === 'PENDING_PROCESSING')).toBe(true);
    expect(documentQueue.add).toHaveBeenCalledTimes(2);
  });

  it('usa jobId baseado no documentId para idempotência do BullMQ', async () => {
    (documentsRepository.create as Mock).mockResolvedValue(makeDocument('doc-xyz'));

    await processUploadBatch([makeFile()]);

    const callArgs = (documentQueue.add as Mock).mock.calls[0];
    expect(callArgs[2]).toMatchObject({ jobId: 'doc-doc-xyz' });
  });
});
