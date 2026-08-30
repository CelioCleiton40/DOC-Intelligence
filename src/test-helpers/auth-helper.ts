/**
 * @fileoverview Helper de autenticação para geração de tokens JWT em suites de testes.
 *
 * @module test-helpers/auth-helper
 */

import jwt, { type SignOptions } from 'jsonwebtoken';
import { JWT_CONFIG, type UserRole, type AuthenticatedUser } from '../infra/security/jwt.config';

export interface TestTokenOptions {
  sub?: string;
  role?: UserRole;
  tenantId?: string;
  expiresIn?: string;
  secret?: string;
  overridePayload?: Record<string, unknown>;
}

/**
 * Gera um token JWT assinado para testes automatizados.
 */
export function generateTestToken(options: TestTokenOptions = {}): string {
  const payload: AuthenticatedUser | Record<string, unknown> = options.overridePayload ?? {
    sub: options.sub ?? 'user-test-01',
    role: options.role ?? 'ATTENDANT',
    tenantId: options.tenantId ?? 'tenant-alpha',
  };

  const secret = options.secret ?? JWT_CONFIG.secret;
  const signOptions: SignOptions = {
    issuer: JWT_CONFIG.issuer,
    audience: JWT_CONFIG.audience,
    expiresIn: (options.expiresIn ?? JWT_CONFIG.expiresIn) as SignOptions['expiresIn'],
  };

  return jwt.sign(payload, secret, signOptions);
}
