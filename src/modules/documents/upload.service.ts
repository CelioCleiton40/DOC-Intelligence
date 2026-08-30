/**
 * @fileoverview Serviço de upload de documentos com defesa em profundidade e scanner.
 *
 * Pipeline: Validação de extensão/MIME -> Magic Bytes -> Scanner Anti-Malware
 * -> Hash SHA-256 -> Deduplicação -> Persistência (Tenant/User) -> Enfileiramento.
 *
 * @module documents/upload.service
 */

import { randomUUID } from 'crypto';
import { documentsRepository } from './documents.repository';
import { storageAdapter } from '../../infra/storage/local-storage.adapter';
import { documentQueue } from '../../infra/queue/queue';
import { computeSHA256FromBuffer } from '../../shared/utils/hash';
import { validateFile } from '../../shared/utils/file-validator';
import { fileScanner } from '../../infra/security/file-scanner.factory';
import { InvalidFileError, MalwareDetectedError } from '../../shared/errors/app.error';
import { logSecurityEvent } from '../../shared/utils/security-logger';
import type { BatchUploadResponseDTO, DocumentSummaryDTO } from '../../shared/types';
import type { AuthenticatedUser } from '../../infra/security/jwt.config';

export interface UploadedFile {
  filename: string;
  mimetype: string;
  buffer: Buffer;
}

/**
 * Processa um lote de arquivos enviados por usuário autenticado.
 */
export async function processUploadBatch(
  files: UploadedFile[],
  user?: AuthenticatedUser
): Promise<BatchUploadResponseDTO> {
  const batchId = `batch_${randomUUID().slice(0, 8)}`;
  const results: DocumentSummaryDTO[] = [];

  for (const file of files) {
    const result = await processSingleFile(file, user);
    results.push(result);
  }

  return { batchId, documents: results };
}

async function processSingleFile(
  file: UploadedFile,
  user?: AuthenticatedUser
): Promise<DocumentSummaryDTO> {
  // 1. Validação de extensão, MIME declarado e Magic Bytes reais
  const validation = validateFile(file.filename, file.mimetype, file.buffer.length, {
    buffer: file.buffer,
  });
  if (!validation.valid) {
    logSecurityEvent({ event: 'FILE_REJECTED', reason: validation.error, userId: user?.sub });
    throw new InvalidFileError(validation.error ?? 'Arquivo inválido');
  }

  // 2. Varredura com scanner anti-malware
  const scanResult = await fileScanner.scanBuffer(file.buffer, file.filename);
  if (!scanResult.isSafe) {
    logSecurityEvent({ event: 'FILE_REJECTED', reason: scanResult.threatName, userId: user?.sub });
    throw new MalwareDetectedError(scanResult.threatName);
  }

  // 3. Deduplicação por hash SHA-256
  const sha256Hash = await computeSHA256FromBuffer(file.buffer);
  const duplicate = await documentsRepository.findByHash(sha256Hash);

  if (duplicate) {
    return {
      documentId: duplicate.id,
      status: 'DUPLICATE',
      duplicate: true,
      originalDocumentId: duplicate.id,
    };
  }

  // 4. Armazenamento e persistência isolada por tenant e usuário
  const storagePath = await storageAdapter.save(file.buffer, file.filename, file.mimetype);
  const document = await documentsRepository.create({
    originalFilename: file.filename,
    sha256Hash,
    mimeType: file.mimetype,
    fileSizeBytes: file.buffer.length,
    storagePath,
    tenantId: user?.tenantId ?? 'default-tenant',
    createdById: user?.sub ?? 'anonymous',
  });

  await documentsRepository.updateStatus(document.id, 'PENDING_PROCESSING');
  await enqueueDocument(document.id, storagePath, file.mimetype);

  logSecurityEvent({
    event: 'DOCUMENT_UPLOADED',
    userId: user?.sub,
    tenantId: user?.tenantId,
    resourceId: document.id,
  });

  return { documentId: document.id, status: 'PENDING_PROCESSING', duplicate: false };
}

async function enqueueDocument(
  documentId: string,
  storagePath: string,
  mimeType: string
): Promise<void> {
  await documentQueue.add(
    'process-document',
    { documentId, storagePath, mimeType, attemptNumber: 1 },
    { jobId: `doc-${documentId}` }
  );
}
