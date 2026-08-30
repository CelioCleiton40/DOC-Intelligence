/**
 * @fileoverview Testes de segurança para Autenticação JWT (OWASP API2).
 *
 * Valida tokens válidos, expirados, adulterados, sem sub, sem role e ausentes.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { buildApp } from '../../app';
import { generateTestToken } from '../../test-helpers/auth-helper';
import type { FastifyInstance } from 'fastify';

vi.mock('../../infra/database/client', () => ({
  default: {
    document: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
    },
    $transaction: vi.fn().mockResolvedValue([[], 0]),
  },
}));

describe('Segurança JWT — Validações de Token', () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    vi.clearAllMocks();
    app = await buildApp();
  });

  it('requisição sem cabeçalho Authorization → 401 UNAUTHORIZED', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/documents',
    });

    expect(res.statusCode).toBe(401);
    const body = JSON.parse(res.body);
    expect(body.error).toMatch(/unauthorized/i);
  });

  it('token com assinatura adulterada/chave incorreta → 401 UNAUTHORIZED', async () => {
    const tokenInvalido = generateTestToken({ secret: 'chave-errada-atacante' });

    const res = await app.inject({
      method: 'GET',
      url: '/documents',
      headers: { authorization: `Bearer ${tokenInvalido}` },
    });

    expect(res.statusCode).toBe(401);
    const body = JSON.parse(res.body);
    expect(body.error).toMatch(/unauthorized/i);
  });

  it('token expirado → 401 UNAUTHORIZED', async () => {
    const tokenExpirado = generateTestToken({ expiresIn: '-1s' });

    const res = await app.inject({
      method: 'GET',
      url: '/documents',
      headers: { authorization: `Bearer ${tokenExpirado}` },
    });

    expect(res.statusCode).toBe(401);
    const body = JSON.parse(res.body);
    expect(body.error).toMatch(/unauthorized/i);
  });

  it('token sem claim sub → 401 UNAUTHORIZED', async () => {
    const tokenSemSub = generateTestToken({ overridePayload: { role: 'ATTENDANT' } });

    const res = await app.inject({
      method: 'GET',
      url: '/documents',
      headers: { authorization: `Bearer ${tokenSemSub}` },
    });

    expect(res.statusCode).toBe(401);
  });

  it('token sem claim role → 401 UNAUTHORIZED', async () => {
    const tokenSemRole = generateTestToken({ overridePayload: { sub: 'user-1' } });

    const res = await app.inject({
      method: 'GET',
      url: '/documents',
      headers: { authorization: `Bearer ${tokenSemRole}` },
    });

    expect(res.statusCode).toBe(401);
  });

  it('token válido e íntegro → 200 OK', async () => {
    const tokenValido = generateTestToken({ sub: 'user-valido', role: 'ATTENDANT' });

    const res = await app.inject({
      method: 'GET',
      url: '/documents',
      headers: { authorization: `Bearer ${tokenValido}` },
    });

    expect(res.statusCode).toBe(200);
  });
});
