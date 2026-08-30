/**
 * @fileoverview Serviço de consulta de documentos.
 *
 * Responsável por busca individual e listagem paginada de documentos
 * com seus resultados de processamento.
 *
 * @module documents/query.service
 */

import { documentsRepository } from './documents.repository';
import { NotFoundError } from '../../shared/errors/app.error';
import type {
  DocumentDetailDTO,
  PaginatedResponseDTO,
} from '../../shared/types';
import type { ListDocumentsQuery } from './documents.schema';
import type { DocumentStatus } from '@prisma/client';

/**
 * Busca um documento por ID com o resultado de processamento associado.
 *
 * @param id - UUID do documento
 * @returns DTO completo do documento com resultado de processamento
 * @throws {NotFoundError} Se o documento não existir
 */
export async function getDocumentById(id: string): Promise<DocumentDetailDTO> {
  const document = await documentsRepository.findById(id);
  if (!document) throw new NotFoundError('Documento', id);
  return toDocumentDetailDTO(document);
}

/**
 * Lista documentos com filtro opcional de status e paginação.
 *
 * @param query - Filtros e parâmetros de paginação validados pelo schema
 * @returns Lista paginada de documentos com metadados de paginação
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
    data: data.map(toDocumentDetailDTO),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

// ─── Helpers de mapeamento ────────────────────────────────────────────────────

type DocumentWithResult = NonNullable<
  Awaited<ReturnType<typeof documentsRepository.findById>>
>;

/**
 * Converte o modelo Prisma para o DTO de resposta da API.
 * Não expõe o `storagePath` interno nem outros campos de infraestrutura.
 *
 * @param doc - Documento com relação `processingResult` carregada
 */
function toDocumentDetailDTO(doc: DocumentWithResult): DocumentDetailDTO {
  return {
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
  };
}
