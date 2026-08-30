/**
 * @fileoverview Configurações e tipos para Autenticação JWT.
 *
 * Payload estrito e minimalista: sub (ID do usuário), role e tenantId.
 *
 * @module infra/security/jwt.config
 */

export type UserRole = 'ATTENDANT' | 'REVIEWER' | 'ADMIN';

export interface AuthenticatedUser {
  sub: string;
  role: UserRole;
  tenantId: string;
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: AuthenticatedUser;
    user: AuthenticatedUser;
  }
}

export const JWT_CONFIG = {
  secret: process.env.JWT_SECRET ?? 'dev-jwt-secret-do-not-use-in-production',
  issuer: 'doc-intelligence',
  audience: 'doc-intelligence-internal',
  expiresIn: '15m',
};
