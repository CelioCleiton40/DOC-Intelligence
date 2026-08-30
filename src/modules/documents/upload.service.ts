/**
 * @fileoverview Serviço de upload de documentos.
 *
 * Orquestra o fluxo de recebimento: validação → hash → deduplicação →
 * persistência → enfileiramento. Cada passo é uma responsabilidade isolada.
 *
 * @module documents/upload.service
 */

import { randomUUID } from 'crypto';
import { documentsRepository } from './documents.repository';
import { storageAdapter } from '../../infra/storage/local-storage.adapter';
import { documentQueue } from '../../infra/queue/queue';
import { computeSHA256FromBuffer } from '../../shared/utils/hash';
import { validateFile } from '../../shared/utils/file-validator';
import { InvalidFileError } from '../../shared/errors/app.error';
import logger from '../../shared/utils/logger';
import type { BatchUploadResponseDTO, DocumentSummaryDTO } from '../../shared/types';

/** Representa um arquivo recebido via multipart. */
export interface UploadedFile {
  filename: string;
  mimetype: string;
  buffer: Buffer;
}

/**
 * Processa um lote de arquivos enviados pelo cliente.
 *
 * Para cada arquivo, o fluxo é:
 * 1. Valida MIME type e tamanho
 * 2. Calcula hash SHA-256 para deduplicação exata
 * 3. Se duplicata → retorna referência ao original sem processar
 * 4. Salva no storage e persiste metadados
 * 5. Enfileira para processamento pela IA
 *
 * @param files - Lista de arquivos recebidos no multipart
 * @returns Resultado do batch com status de cada arquivo
 * @throws {InvalidFileError} Se algum arquivo não passar na validação
 */
export async function processUploadBatch(
  files: UploadedFile[]
): Promise<BatchUploadResponseDTO> {
  const batchId = `batch_${randomUUID().slice(0, 8)}`;
  const results: DocumentSummaryDTO[] = [];

  for (const file of files) {
    const result = await processSingleFile(file);
    results.push(result);
  }

  return { batchId, documents: results };
}

/**
 * Processa um único arquivo do batch.
 * Valida → hash → dedup → salva → enfileira.
 *
 * @param file - Arquivo a processar
 * @returns Resumo do resultado para o cliente
 */
async function processSingleFile(file: UploadedFile): Promise<DocumentSummaryDTO> {
  validateOrThrow(file);

  const sha256Hash = await computeSHA256FromBuffer(file.buffer);
  const duplicate = await documentsRepository.findByHash(sha256Hash);

  if (duplicate) {
    logger.info({ msg: 'Duplicata detectada', originalId: duplicate.id });
    return { documentId: duplicate.id, status: 'DUPLICATE', duplicate: true, originalDocumentId: duplicate.id };
  }

  const storagePath = await storageAdapter.save(file.buffer, file.filename, file.mimetype);
  const document = await documentsRepository.create({
    originalFilename: file.filename,
    sha256Hash,
    mimeType: file.mimetype,
    fileSizeBytes: file.buffer.length,
    storagePath,
  });

  await documentsRepository.updateStatus(document.id, 'PENDING_PROCESSING');
  await enqueueDocument(document.id, storagePath, file.mimetype);

  logger.info({ msg: 'Documento enfileirado', documentId: document.id });
  return { documentId: document.id, status: 'PENDING_PROCESSING', duplicate: false };
}

/**
 * Valida o arquivo e lança erro tipado se inválido.
 * Garante que erros de validação sejam capturados como `InvalidFileError`.
 */
function validateOrThrow(file: UploadedFile): void {
  const validation = validateFile(file.filename, file.mimetype, file.buffer.length);
  if (!validation.valid) {
    throw new InvalidFileError(validation.error ?? 'Arquivo inválido');
  }
}

/**
 * Enfileira um documento para processamento assíncrono.
 * Usa o `documentId` como `jobId` para idempotência — o BullMQ
 * ignora o enfileiramento se o job já existir com esse ID.
 */
async function enqueueDocument(
  documentId: string,
  storagePath: string,
  mimeType: string
): Promise<void> {
  await documentQueue.add(
    'process-document',
    { documentId, storagePath, mimeType, attemptNumber: 1 },
    { jobId: `doc-${documentId}` } // idempotência
  );
}
