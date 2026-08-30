/**
 * @fileoverview Testes de integração de endpoints via Fastify inject.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Mock } from 'vitest';
import { buildApp } from '../app';
import { generateTestToken } from '../test-helpers/auth-helper';
import type { FastifyInstance } from 'fastify';

vi.mock('../infra/database/client', () => ({
  default: {
    document: {
      findUnique: vi.fn(),
      findFirst: vi.fn().mockResolvedValue(null),
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
    },
    $queryRaw: vi.fn().mockResolvedValue([]),
  },
}));

vi.mock('../infra/queue/queue', () => ({
  documentQueue: {
    getWaitingCount: vi.fn().mockResolvedValue(5),
    getActiveCount: vi.fn().mockResolvedValue(2),
  },
}));

import prisma from '../infra/database/client';

describe('Fastify App Endpoints', () => {
  let app: FastifyInstance;
  const adminToken = generateTestToken({ role: 'ADMIN' });
  const reviewerToken = generateTestToken({ role: 'REVIEWER' });
  const attendantToken = generateTestToken({ role: 'ATTENDANT' });

  beforeEach(async () => {
    vi.clearAllMocks();
    app = await buildApp();
  });

  it('GET /health retorna status ok (rota pública)', async () => {
    const response = await app.inject({ method: 'GET', url: '/health' });
    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.status).toBe('ok');
  });

  it('GET /monitoring/queue-health com token ADMIN retorna métricas', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/monitoring/queue-health',
      headers: { authorization: `Bearer ${adminToken}` },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.queueDepth).toBe(7);
  });

  it('GET /documents/:id com ID inválido retorna 400', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/documents/nao-e-uuid',
      headers: { authorization: `Bearer ${attendantToken}` },
    });

    expect(response.statusCode).toBe(400);
  });

  it('GET /documents/:id com documento não encontrado retorna 404', async () => {
    (prisma.document.findFirst as Mock).mockResolvedValue(null);

    const response = await app.inject({
      method: 'GET',
      url: '/documents/a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      headers: { authorization: `Bearer ${attendantToken}` },
    });

    expect(response.statusCode).toBe(404);
  });

  it('GET /review/queue com token REVIEWER retorna lista', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/review/queue',
      headers: { authorization: `Bearer ${reviewerToken}` },
    });

    expect(response.statusCode).toBe(200);
  });

  it('PATCH /review/:documentId com body inválido retorna 400', async () => {
    const response = await app.inject({
      method: 'PATCH',
      url: '/review/a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      headers: { authorization: `Bearer ${reviewerToken}` },
      payload: { action: 'INVALID_ACTION' },
    });

    expect(response.statusCode).toBe(400);
  });
});
