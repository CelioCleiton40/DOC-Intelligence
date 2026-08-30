import type { FastifyInstance } from 'fastify';
import {
  uploadDocumentsHandler,
  getDocumentHandler,
  listDocumentsHandler,
} from './documents.controller';

/**
 * Rotas do módulo de documentos.
 *
 * POST   /documents/upload  — upload de um ou mais documentos
 * GET    /documents          — listagem com filtros e paginação
 * GET    /documents/:id      — consulta de documento por ID
 */
export async function documentsRoutes(fastify: FastifyInstance) {
  fastify.post('/upload', uploadDocumentsHandler);
  fastify.get('/', listDocumentsHandler);
  fastify.get('/:id', getDocumentHandler);
}
