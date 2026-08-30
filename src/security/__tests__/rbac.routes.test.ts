/**
 * @fileoverview Testes de segurança para controle de acesso baseado em papéis (RBAC - OWASP API5).
 *
 * Garante que cada rota seja acessada estritamente pelos papéis autorizados.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { buildApp } from '../../app';
import { generateTestToken } from '../../test-helpers/auth-helper';
import type { FastifyInstance } from 'fastify';

vi.mock('../../infra/database/client', () => ({
  default: {
    document: {
      findFirst: vi.fn().mockResolvedValue(null),
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
    },
    $queryRaw: vi.fn().mockResolvedValue([]),
  },
}));

vi.mock('../../infra/queue/queue', () => ({
  documentQueue: {
    getWaitingCount: vi.fn().mockResolvedValue(0),
    getActiveCount: vi.fn().mockResolvedValue(0),
  },
}));

describe('Segurança RBAC — Controle de Acesso por Rota', () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    vi.clearAllMocks();
    app = await buildApp();
  });

  const tokenAttendant = generateTestToken({ role: 'ATTENDANT' });
  const tokenReviewer = generateTestToken({ role: 'REVIEWER' });
  const tokenAdmin = generateTestToken({ role: 'ADMIN' });

  it('Attendant tentando acessar fila de revisão → 403 FORBIDDEN', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/review/queue',
      headers: { authorization: `Bearer ${tokenAttendant}` },
    });

    expect(res.statusCode).toBe(403);
    const body = JSON.parse(res.body);
    expect(body.error).toMatch(/forbidden/i);
  });

  it('Attendant tentando acessar métricas de monitoramento → 403 FORBIDDEN', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/monitoring/queue-health',
      headers: { authorization: `Bearer ${tokenAttendant}` },
    });

    expect(res.statusCode).toBe(403);
    const body = JSON.parse(res.body);
    expect(body.error).toMatch(/forbidden/i);
  });

  it('Reviewer acessando fila de revisão → 200 OK', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/review/queue',
      headers: { authorization: `Bearer ${tokenReviewer}` },
    });

    expect(res.statusCode).toBe(200);
  });

  it('Reviewer tentando acessar monitoramento administrativo → 403 FORBIDDEN', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/monitoring/queue-health',
      headers: { authorization: `Bearer ${tokenReviewer}` },
    });

    expect(res.statusCode).toBe(403);
  });

  it('Admin acessando monitoramento administrativo → 200 OK', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/monitoring/queue-health',
      headers: { authorization: `Bearer ${tokenAdmin}` },
    });

    expect(res.statusCode).toBe(200);
  });
});
