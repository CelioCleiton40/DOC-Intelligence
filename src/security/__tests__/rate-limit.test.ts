/**
 * @fileoverview Testes de segurança para Rate Limiting (OWASP API4).
 *
 * Garante que o limite de requisições seja aplicado por usuário/IP e retorne 429.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import Fastify from 'fastify';
import rateLimit from '@fastify/rate-limit';
import jwt from '@fastify/jwt';
import { JWT_CONFIG } from '../../infra/security/jwt.config';
import { generateTestToken } from '../../test-helpers/auth-helper';
import { authenticateJwt } from '../../infra/security/auth.middleware';

describe('Segurança Rate Limiting — Proteção contra Esgotamento', () => {
  let app: ReturnType<typeof Fastify>;

  beforeEach(async () => {
    vi.clearAllMocks();
    app = Fastify();

    await app.register(jwt, { secret: JWT_CONFIG.secret });

    await app.register(rateLimit, {
      max: 3, // Limite baixo para teste unitário determinístico
      timeWindow: '1 minute',
      keyGenerator: (req) => {
        const auth = req.headers.authorization;
        if (auth && auth.startsWith('Bearer ')) {
          const decoded = app.jwt.decode<{ sub?: string }>(auth.slice(7));
          if (decoded?.sub) return decoded.sub;
        }
        return req.ip;
      },
      errorResponseBuilder: (_req, context) => ({
        statusCode: 429,
        error: 'RATE_LIMIT_EXCEEDED',
        message: `Limite de taxa excedido. Tente em ${context.after}`,
      }),
    });

    app.get('/test-endpoint', { preHandler: [authenticateJwt] }, async () => ({
      status: 'ok',
    }));
  });

  it('permite requisições dentro do limite e bloqueia a subsequente com 429', async () => {
    const tokenUserA = generateTestToken({ sub: 'user-rate-limit-a' });

    // 3 requisições permitidas
    for (let i = 0; i < 3; i++) {
      const res = await app.inject({
        method: 'GET',
        url: '/test-endpoint',
        headers: { authorization: `Bearer ${tokenUserA}` },
      });
      expect(res.statusCode).toBe(200);
    }

    // 4ª requisição deve retornar 429
    const blockedRes = await app.inject({
      method: 'GET',
      url: '/test-endpoint',
      headers: { authorization: `Bearer ${tokenUserA}` },
    });

    expect(blockedRes.statusCode).toBe(429);
    const body = JSON.parse(blockedRes.body);
    expect(body.error).toBe('RATE_LIMIT_EXCEEDED');
  });

  it('mantém buckets isolados para usuários distintos', async () => {
    const tokenUserA = generateTestToken({ sub: 'user-bucket-a' });
    const tokenUserB = generateTestToken({ sub: 'user-bucket-b' });

    // Esgota limite do Usuário A
    for (let i = 0; i < 3; i++) {
      await app.inject({
        method: 'GET',
        url: '/test-endpoint',
        headers: { authorization: `Bearer ${tokenUserA}` },
      });
    }

    // Usuário B ainda deve conseguir fazer requisição normalmente
    const resUserB = await app.inject({
      method: 'GET',
      url: '/test-endpoint',
      headers: { authorization: `Bearer ${tokenUserB}` },
    });

    expect(resUserB.statusCode).toBe(200);
  });
});
