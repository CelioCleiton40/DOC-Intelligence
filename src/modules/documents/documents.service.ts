import { randomUUID } from 'crypto';
import { documentsRepository } from './documents.repository';
import { storageAdapter } from '../../infra/storage/local-storage.adapter';
import { documentQueue } from '../../infra/queue/queue';
import { computeSHA256FromBuffer } from '../../shared/utils/hash';
import { validateFile } from '../../shared/utils/file-validator';
import {
  DuplicateDocumentError,
  InvalidFileError,
  NotFoundError,
} from '../../shared/errors/app.error';
import logger from '../../shared/utils/logger';
import type {
  BatchUploadResponseDTO,
  DocumentDetailDTO,
  DocumentSummaryDTO,
  PaginatedResponseDTO,
} from '../../shared/types';
import type { ListDocumentsQuery } from './documents.schema';
import type { DocumentStatus } from '@prisma/client';

interface UploadedFile {
  filename: string;
  mimetype: string;
  buffer: Buffer;
}

/**
 * Orquestra o fluxo de upload:
 * 1. Valida cada arquivo
 * 2. Calcula hash SHA-256
 * 3. Verifica duplicidade
 * 4. Persiste no storage e banco
 * 5. Enfileira para processamento
 *
 * Idempotência: arquivos com hash idêntico retornam referência ao original
 * sem reprocessar (economia de custo de IA e consistência de dados).
 */
export async function uploadDocuments(
  files: UploadedFile[]
): Promise<BatchUploadResponseDTO> {
  const batchId = `batch_${randomUUID().slice(0, 8)}`;
  const results: DocumentSummaryDTO[] = [];

  for (const file of files) {
    try {
      // 1. Validação
      const validation = validateFile(file.filename, file.mimetype, file.buffer.length);
      if (!validation.valid) {
        throw new InvalidFileError(validation.error ?? 'Arquivo inválido');
      }

      // 2. Hash SHA-256
      const sha256Hash = await computeSHA256FromBuffer(file.buffer);

      // 3. Verificação de duplicidade
      const existing = await documentsRepository.findByHash(sha256Hash);
      if (existing) {
        logger.info({
          msg: 'Documento duplicado detectado',
          documentId: existing.id,
          originalFilename: file.filename,
        });
        results.push({
          documentId: existing.id,
          status: 'DUPLICATE',
          duplicate: true,
          originalDocumentId: existing.id,
        });
        continue;
      }

      // 4. Salvar no storage
      const storagePath = await storageAdapter.save(
        file.buffer,
        file.filename,
        file.mimetype
      );

      // 5. Persistir metadados
      const document = await documentsRepository.create({
        originalFilename: file.filename,
        sha256Hash,
        mimeType: file.mimetype,
        fileSizeBytes: file.buffer.length,
        storagePath,
      });

      // 6. Atualizar status para PENDING_PROCESSING
      await documentsRepository.updateStatus(document.id, 'PENDING_PROCESSING');

      // 7. Enfileirar
      await documentQueue.add(
        'process-document',
        {
          documentId: document.id,
          storagePath,
          mimeType: file.mimetype,
          attemptNumber: 1,
        },
        {
          jobId: `doc-${document.id}`, // Idempotência: mesmo documentId → mesmo job
        }
      );

      logger.info({
        msg: 'Documento enfileirado para processamento',
        documentId: document.id,
        batchId,
      });

      results.push({
        documentId: document.id,
        status: 'PENDING_PROCESSING',
        duplicate: false,
      });
    } catch (error) {
      if (error instanceof InvalidFileError || error instanceof DuplicateDocumentError) {
        throw error;
      }
      logger.error({
        msg: 'Erro ao processar upload de arquivo',
        filename: file.filename,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  return { batchId, documents: results };
}

/**
 * Consulta documento por ID com resultado de processamento.
 */
export async function getDocumentById(id: string): Promise<DocumentDetailDTO> {
  const document = await documentsRepository.findById(id);

  if (!document) {
    throw new NotFoundError('Documento', id);
  }

  return {
    id: document.id,
    originalFilename: document.originalFilename,
    mimeType: document.mimeType,
    fileSizeBytes: document.fileSizeBytes,
    status: document.status,
    createdAt: document.createdAt.toISOString(),
    updatedAt: document.updatedAt.toISOString(),
    processingResult: document.processingResult
      ? {
          documentType: document.processingResult.documentType,
          extractedFields: document.processingResult.extractedFields as Record<string, string> | null,
          suggestedFilename: document.processingResult.suggestedFilename,
          confidenceScore: document.processingResult.confidenceScore,
          confidenceThresholdUsed: document.processingResult.confidenceThresholdUsed,
          failureReason: document.processingResult.failureReason,
          aiProvider: document.processingResult.aiProvider,
          aiModelVersion: document.processingResult.aiModelVersion,
          promptVersion: document.processingResult.promptVersion,
          createdAt: document.processingResult.createdAt.toISOString(),
        }
      : null,
  };
}

/**
 * Lista documentos com filtro de status e paginação.
 */
export async function listDocuments(
  query: ListDocumentsQuery
): Promise<PaginatedResponseDTO<DocumentDetailDTO>> {
  const { data, total } = await documentsRepository.listDocuments({
    status: query.status as DocumentStatus | undefined,
    page: query.page,
    limit: query.limit,
  });

  return {
    data: data.map((doc) => ({
      id: doc.id,
      originalFilename: doc.originalFilename,
      mimeType: doc.mimeType,
      fileSizeBytes: doc.fileSizeBytes,
      status: doc.status,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
      processingResult: doc.processingResult
        ? {
            documentType: doc.processingResult.documentType,
            extractedFields: doc.processingResult.extractedFields as Record<string, string> | null,
            suggestedFilename: doc.processingResult.suggestedFilename,
            confidenceScore: doc.processingResult.confidenceScore,
            confidenceThresholdUsed: doc.processingResult.confidenceThresholdUsed,
            failureReason: doc.processingResult.failureReason,
            aiProvider: doc.processingResult.aiProvider,
            aiModelVersion: doc.processingResult.aiModelVersion,
            promptVersion: doc.processingResult.promptVersion,
            createdAt: doc.processingResult.createdAt.toISOString(),
          }
        : null,
    })),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}
