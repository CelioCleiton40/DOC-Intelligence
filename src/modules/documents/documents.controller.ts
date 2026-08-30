/**
 * @fileoverview Controller de documentos — camada HTTP.
 *
 * Responsabilidades: parsear a requisição, validar schemas, chamar o
 * serviço e formatar a resposta. Sem regras de negócio aqui.
 *
 * @module documents/documents.controller
 */

import type { FastifyRequest, FastifyReply } from 'fastify';
import { processUploadBatch } from './upload.service';
import { getDocumentById, listDocuments } from './query.service';
import { ListDocumentsQuerySchema, DocumentIdParamSchema } from './documents.schema';
import { AppError } from '../../shared/errors/app.error';
import logger from '../../shared/utils/logger';

/**
 * `POST /documents/upload`
 *
 * Recebe um ou mais arquivos via multipart e inicia o fluxo de
 * upload → deduplicação → enfileiramento.
 *
 * @returns 201 com `batchId` e status de cada arquivo
 */
export async function uploadDocumentsHandler(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  const files = await extractFiles(request);

  if (files.length === 0) {
    return reply.status(422).send({ error: 'INVALID_REQUEST', message: 'Nenhum arquivo enviado' });
  }

  try {
    const result = await processUploadBatch(files);
    return reply.status(201).send(result);
  } catch (error) {
    return handleError(error, reply);
  }
}

/**
 * `GET /documents/:id`
 *
 * Retorna o documento com o resultado de processamento associado.
 *
 * @returns 200 com `DocumentDetailDTO` ou 404 se não encontrado
 */
export async function getDocumentHandler(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
): Promise<void> {
  const parsed = DocumentIdParamSchema.safeParse(request.params);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', message: parsed.error.errors[0]?.message });
  }

  try {
    const document = await getDocumentById(parsed.data.id);
    return reply.status(200).send(document);
  } catch (error) {
    return handleError(error, reply);
  }
}

/**
 * `GET /documents?status=&page=&limit=`
 *
 * Lista documentos com filtro opcional de status e paginação.
 *
 * @returns 200 com lista paginada de `DocumentDetailDTO`
 */
export async function listDocumentsHandler(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  const parsed = ListDocumentsQuerySchema.safeParse(request.query);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', message: parsed.error.errors[0]?.message });
  }

  try {
    const result = await listDocuments(parsed.data);
    return reply.status(200).send(result);
  } catch (error) {
    return handleError(error, reply);
  }
}

// ─── Helpers privados ─────────────────────────────────────────────────────────

/** Extrai todos os arquivos do multipart da requisição. */
async function extractFiles(request: FastifyRequest) {
  const parts = request.parts();
  const files: Array<{ filename: string; mimetype: string; buffer: Buffer }> = [];

  for await (const part of parts) {
    if (part.type === 'file') {
      const buffer = await part.toBuffer();
      files.push({ filename: part.filename ?? 'unknown', mimetype: part.mimetype, buffer });
    }
  }
  return files;
}

/**
 * Converte erros tipados em respostas HTTP.
 * Erros não esperados geram 500 sem vazar detalhes internos.
 */
function handleError(error: unknown, reply: FastifyReply): void {
  if (error instanceof AppError) {
    reply.status(error.statusCode).send({ error: error.code, message: error.message });
    return;
  }
  logger.error({ msg: 'Erro inesperado no controller', error: String(error) });
  reply.status(500).send({ error: 'INTERNAL_ERROR', message: 'Erro interno' });
}
