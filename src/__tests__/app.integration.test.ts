/**
 * @fileoverview Testes de integração de endpoints via Fastify inject.
 *
 * Valida roteamento, middlewares, plugins e handlers de erro da aplicação.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Mock } from 'vitest';
import { buildApp } from '../app';
import type { FastifyInstance } from 'fastify';

// ─── Mocks ────────────────────────────────────────────────────────────────────

vi.mock('../infra/database/client', () => ({
  default: {
    document: {
      findUnique: vi.fn(),
      findMany: vi.fn().mockResolvedValue([]),
      findFirst: vi.fn().mockResolvedValue(null),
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

  beforeEach(async () => {
    vi.clearAllMocks();
    app = await buildApp();
  });

  it('GET /health retorna status ok', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/health',
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.status).toBe('ok');
    expect(body.service).toBe('doc-intelligence');
  });

  it('GET /monitoring/queue-health retorna métricas da fila', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/monitoring/queue-health',
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.queueDepth).toBe(7); // 5 waiting + 2 active
    expect(body.workerCount).toBe(2);
  });

  it('GET /documents/:id com ID inválido (não UUID) retorna 400', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/documents/nao-e-uuid',
    });

    expect(response.statusCode).toBe(400);
    const body = JSON.parse(response.body);
    expect(body.error).toBe('VALIDATION_ERROR');
  });

  it('GET /documents/:id com documento não encontrado retorna 404', async () => {
    (prisma.document.findUnique as Mock).mockResolvedValue(null);

    const response = await app.inject({
      method: 'GET',
      url: '/documents/a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    });

    expect(response.statusCode).toBe(404);
    const body = JSON.parse(response.body);
    expect(body.error).toBe('NOT_FOUND');
  });

  it('GET /review/queue retorna lista de documentos para revisão', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/review/queue',
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body).toHaveProperty('data');
    expect(body).toHaveProperty('count');
  });

  it('PATCH /review/:documentId com body inválido retorna 400', async () => {
    const response = await app.inject({
      method: 'PATCH',
      url: '/review/a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      payload: { action: 'INVALID_ACTION' },
    });

    expect(response.statusCode).toBe(400);
    const body = JSON.parse(response.body);
    expect(body.error).toBe('VALIDATION_ERROR');
  });
});
