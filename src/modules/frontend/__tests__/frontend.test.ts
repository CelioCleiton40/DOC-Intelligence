/**
 * @fileoverview Testes para o módulo Frontend e gerador de dev-tokens.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../../../app';

describe('Frontend & Dev Token Module', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET / retorna a página HTML do dashboard de testes com 200 OK', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/',
    });

    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toContain('text/html');
    expect(res.body).toContain('DOC Intelligence');
    expect(res.body).toContain('Studio v1.0');
  });

  it('POST /auth/dev-token gera token JWT assinado para o papel solicitado', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/dev-token',
      payload: {
        sub: 'tester-01',
        role: 'REVIEWER',
        tenantId: 'tenant-test',
      },
    });

    expect(res.statusCode).toBe(200);
    const json = JSON.parse(res.body);
    expect(json.token).toBeDefined();
    expect(json.user).toEqual({
      sub: 'tester-01',
      role: 'REVIEWER',
      tenantId: 'tenant-test',
    });
  });
});
