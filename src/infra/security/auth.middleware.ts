/**
 * @fileoverview Middlewares de autenticação JWT e autorização baseada em papéis (RBAC).
 *
 * @module infra/security/auth.middleware
 */

import type { FastifyRequest, FastifyReply } from 'fastify';
import { UnauthorizedError, ForbiddenError } from '../../shared/errors/app.error';
import type { AuthenticatedUser, UserRole } from './jwt.config';

/**
 * Middleware para validar o token JWT presente no cabeçalho Authorization: Bearer <token>.
 */
export async function authenticateJwt(
  request: FastifyRequest,
  _reply: FastifyReply
): Promise<void> {
  try {
    const decoded = await request.jwtVerify<AuthenticatedUser>();
    if (!decoded || !decoded.sub || !decoded.role) {
      throw new UnauthorizedError('Token JWT inválido: claims obrigatórias ausentes');
    }
    request.user = decoded;
  } catch (error) {
    if (error instanceof UnauthorizedError) throw error;
    throw new UnauthorizedError('Token JWT ausente, expirado ou inválido');
  }
}

/**
 * Middleware RBAC: exige que o usuário autenticado possua um dos papéis permitidos.
 */
export function requireRole(allowedRoles: UserRole[]) {
  return async (request: FastifyRequest, _reply: FastifyReply): Promise<void> => {
    if (!request.user) {
      throw new UnauthorizedError('Usuário não autenticado');
    }

    const user = request.user as AuthenticatedUser;
    if (!allowedRoles.includes(user.role)) {
      throw new ForbiddenError(
        `Acesso negado: o papel "${user.role}" não possui permissão para este recurso`
      );
    }
  };
}
