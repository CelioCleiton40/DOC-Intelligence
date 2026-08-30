/**
 * @fileoverview Serviço de consulta de documentos com proteção estrita contra BOLA/IDOR.
 *
 * Aplica autorização em nível de objeto diretamente na query do banco:
 * - ATTENDANT: acessa apenas documentos do seu próprio tenant e criados por si mesmo.
 * - REVIEWER / ADMIN: acessam documentos do tenant.
 * Tentativas de acesso não autorizado retornam 404 (sem vazar existência).
 *
 * @module documents/query.service
 */

import { documentsRepository } from './documents.repository';
import { NotFoundError } from '../../shared/errors/app.error';
import { logSecurityEvent } from '../../shared/utils/security-logger';
import type { DocumentDetailDTO, PaginatedResponseDTO } from '../../shared/types';
import type { ListDocumentsQuery } from './documents.schema';
import type { DocumentStatus } from '@prisma/client';
import type { AuthenticatedUser } from '../../infra/security/jwt.config';

/**
 * Busca documento aplicando isolamento de tenant e usuário (Anti-BOLA).
 */
export async function getDocumentById(
  id: string,
  user?: AuthenticatedUser
): Promise<DocumentDetailDTO> {
  const isPrivileged = user?.role === 'ADMIN' || user?.role === 'REVIEWER';
  const filter = {
    tenantId: user?.tenantId,
    createdById: isPrivileged ? undefined : user?.sub,
  };

  const document = await documentsRepository.findById(id, filter);

  if (!document) {
    logSecurityEvent({
      event: 'ACCESS_DENIED',
      userId: user?.sub,
      tenantId: user?.tenantId,
      resourceId: id,
      reason: 'BOLA protection: recurso inexistente ou não pertencente ao usuário/tenant',
    });
    // Política consistente: 404 para não confirmar a existência do recurso a terceiros
    throw new NotFoundError('Documento', id);
  }

  logSecurityEvent({
    event: 'DOCUMENT_ACCESSED',
    userId: user?.sub,
    tenantId: user?.tenantId,
    resourceId: id,
  });

  return toDocumentDetailDTO(document);
}

/**
 * Lista documentos filtrados pelo escopo do usuário autenticado.
 */
export async function listDocuments(
  query: ListDocumentsQuery,
  user?: AuthenticatedUser
): Promise<PaginatedResponseDTO<DocumentDetailDTO>> {
  const isPrivileged = user?.role === 'ADMIN' || user?.role === 'REVIEWER';

  const { data, total } = await documentsRepository.listDocuments({
    tenantId: user?.tenantId,
    createdById: isPrivileged ? undefined : user?.sub,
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
