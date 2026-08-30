/**
 * @fileoverview Rotas do módulo de documentos com autenticação e RBAC.
 *
 * @module documents/documents.routes
 */

import type { FastifyInstance } from 'fastify';
import {
  uploadDocumentsHandler,
  getDocumentHandler,
  listDocumentsHandler,
} from './documents.controller';
import { authenticateJwt, requireRole } from '../../infra/security/auth.middleware';

export async function documentRoutes(app: FastifyInstance): Promise<void> {
  // Upload permitido para ATTENDANT e ADMIN
  app.post(
    '/upload',
    { preHandler: [authenticateJwt, requireRole(['ATTENDANT', 'ADMIN'])] },
    uploadDocumentsHandler
  );

  // Consulta por ID com proteção Anti-BOLA
  app.get(
    '/:id',
    { preHandler: [authenticateJwt, requireRole(['ATTENDANT', 'REVIEWER', 'ADMIN'])] },
    getDocumentHandler
  );

  // Listagem paginada no escopo do usuário
  app.get(
    '/',
    { preHandler: [authenticateJwt, requireRole(['ATTENDANT', 'REVIEWER', 'ADMIN'])] },
    listDocumentsHandler
  );
}
