/**
 * @fileoverview Testes de segurança de upload: Magic Bytes e Scanner Anti-Malware.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { processUploadBatch } from '../../modules/documents/upload.service';
import { fileScanner } from '../../infra/security/file-scanner.factory';
import type { Mock } from 'vitest';

vi.mock('../../infra/storage/local-storage.adapter', () => ({
  storageAdapter: { save: vi.fn().mockResolvedValue('2026/08/30/doc.jpg') },
}));

vi.mock('../../infra/queue/queue', () => ({
  documentQueue: { add: vi.fn().mockResolvedValue(undefined) },
}));

vi.mock('../../modules/documents/documents.repository', () => ({
  documentsRepository: {
    findByHash: vi.fn().mockResolvedValue(null),
    create: vi.fn().mockResolvedValue({ id: 'uuid-1', status: 'UPLOADED' }),
    updateStatus: vi.fn().mockResolvedValue(undefined),
  },
}));

describe('Segurança de Upload — Defesa em Profundidade', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('arquivo executável disfarçado de JPG (MIME declarado vs Magic Bytes reais) → 422 INVALID_FILE', async () => {
    // Cabeçalho MZ (executável DOS/Windows) disfarçado de image/jpeg
    const exeBuffer = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]);
    const fakeFile = {
      filename: 'foto_documento.jpg',
      mimetype: 'image/jpeg',
      buffer: exeBuffer,
    };

    await expect(processUploadBatch([fakeFile])).rejects.toMatchObject({
      code: 'INVALID_FILE',
    });
  });

  it('arquivo com ameaça detectada pelo FileScanner → 422 MALWARE_DETECTED', async () => {
    // Buffer JPEG válido
    const validJpegBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);

    // Simula detecção de vírus pelo scanner
    vi.spyOn(fileScanner, 'scanBuffer').mockResolvedValueOnce({
      isSafe: false,
      threatName: 'Eicar-Test-Signature',
      scannerEngine: 'clamav-test',
    });

    const file = {
      filename: 'documento_infectado.jpg',
      mimetype: 'image/jpeg',
      buffer: validJpegBuffer,
    };

    await expect(processUploadBatch([file])).rejects.toMatchObject({
      code: 'MALWARE_DETECTED',
    });
  });

  it('arquivo válido com magic bytes autênticos e scanner limpo → 201 sucesso', async () => {
    const validJpegBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
    vi.spyOn(fileScanner, 'scanBuffer').mockResolvedValueOnce({
      isSafe: true,
      scannerEngine: 'noop-test',
    });

    const file = {
      filename: 'rg_autentico.jpg',
      mimetype: 'image/jpeg',
      buffer: validJpegBuffer,
    };

    const res = await processUploadBatch([file]);
    expect(res.documents[0].status).toBe('PENDING_PROCESSING');
  });
});
