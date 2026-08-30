import type { FastifyRequest, FastifyReply } from 'fastify';
import * as documentsService from './documents.service';
import { ListDocumentsQuerySchema, DocumentIdParamSchema } from './documents.schema';
import { AppError } from '../../shared/errors/app.error';
import logger from '../../shared/utils/logger';

/**
 * Controller: recebe a requisição HTTP, valida schemas, chama o service,
 * formata a resposta. Sem regras de negócio aqui.
 */

export async function uploadDocumentsHandler(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const parts = request.parts();
  const files: Array<{ filename: string; mimetype: string; buffer: Buffer }> = [];

  for await (const part of parts) {
    if (part.type === 'file') {
      const buffer = await part.toBuffer();
      files.push({
        filename: part.filename ?? 'unknown',
        mimetype: part.mimetype,
        buffer,
      });
    }
  }

  if (files.length === 0) {
    return reply.status(422).send({
      error: 'INVALID_REQUEST',
      message: 'Nenhum arquivo enviado',
    });
  }

  try {
    const result = await documentsService.uploadDocuments(files);
    return reply.status(201).send(result);
  } catch (error) {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        error: error.code,
        message: error.message,
      });
    }
    logger.error({
      msg: 'Erro inesperado no upload',
      error: error instanceof Error ? error.message : String(error),
    });
    return reply.status(500).send({ error: 'INTERNAL_ERROR', message: 'Erro interno' });
  }
}

export async function getDocumentHandler(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
) {
  const parsed = DocumentIdParamSchema.safeParse(request.params);
  if (!parsed.success) {
    return reply.status(400).send({
      error: 'VALIDATION_ERROR',
      message: parsed.error.errors[0]?.message,
    });
  }

  try {
    const document = await documentsService.getDocumentById(parsed.data.id);
    return reply.status(200).send(document);
  } catch (error) {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        error: error.code,
        message: error.message,
      });
    }
    return reply.status(500).send({ error: 'INTERNAL_ERROR', message: 'Erro interno' });
  }
}

export async function listDocumentsHandler(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const parsed = ListDocumentsQuerySchema.safeParse(request.query);
  if (!parsed.success) {
    return reply.status(400).send({
      error: 'VALIDATION_ERROR',
      message: parsed.error.errors[0]?.message,
    });
  }

  try {
    const result = await documentsService.listDocuments(parsed.data);
    return reply.status(200).send(result);
  } catch (error) {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        error: error.code,
        message: error.message,
      });
    }
    return reply.status(500).send({ error: 'INTERNAL_ERROR', message: 'Erro interno' });
  }
}
