/**
 * @fileoverview Rotas para o Frontend Dashboard de Teste e Geração de Tokens de Desenvolvimento.
 *
 * @module frontend/frontend.routes
 */

import type { FastifyPluginAsync } from 'fastify';
import { getDashboardHTML } from './dashboard.template';
import { type UserRole } from '../../infra/security/jwt.config';

export const frontendRoutes: FastifyPluginAsync = async (app) => {
  // Rota principal do Dashboard Web
  app.get('/', async (_request, reply) => {
    reply.type('text/html; charset=utf-8');
    return getDashboardHTML();
  });

  // Rota de apoio para geração instantânea de tokens JWT de teste
  app.post<{
    Body: { sub?: string; role?: UserRole; tenantId?: string };
  }>('/auth/dev-token', async (request, reply) => {
    const { sub = 'user-dev-01', role = 'ATTENDANT', tenantId = 'tenant-alpha' } = request.body ?? {};
    const token = app.jwt.sign({ sub, role, tenantId });
    return reply.send({
      token,
      user: { sub, role, tenantId },
      expiresIn: '15m',
    });
  });
};
