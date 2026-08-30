/**
 * @fileoverview Testes de segurança contra BOLA / IDOR (OWASP API1).
 *
 * Garante que um Attendant não consiga acessar documentos pertencentes
 * a outro usuário, retornando 404 (sem confirmar existência do ID).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Mock } from 'vitest';
import { buildApp } from '../../app';
import { generateTestToken } from '../../test-helpers/auth-helper';
import type { FastifyInstance } from 'fastify';

vi.mock('../../infra/database/client', () => ({
  default: {
    document: {
      findFirst: vi.fn(),
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
    },
    $transaction: vi.fn().mockResolvedValue([[], 0]),
  },
}));

import prisma from '../../infra/database/client';

function makeDoc(id: string, createdById: string, tenantId = 'tenant-alpha') {
  return {
    id,
    originalFilename: 'doc.jpg',
    mimeType: 'image/jpeg',
    fileSizeBytes: 1024,
    status: 'APPROVED',
    tenantId,
    createdById,
    createdAt: new Date(),
    updatedAt: new Date(),
    processingResult: null,
  };
}

describe('Segurança BOLA — Isolamento em Nível de Objeto', () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    vi.clearAllMocks();
    app = await buildApp();
  });

  const docId = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
  const tokenUserA = generateTestToken({ sub: 'user-a', role: 'ATTENDANT', tenantId: 'tenant-alpha' });
  const tokenUserB = generateTestToken({ sub: 'user-b', role: 'ATTENDANT', tenantId: 'tenant-alpha' });
  const tokenReviewer = generateTestToken({ sub: 'rev-1', role: 'REVIEWER', tenantId: 'tenant-alpha' });
  const tokenAdmin = generateTestToken({ sub: 'adm-1', role: 'ADMIN', tenantId: 'tenant-alpha' });

  it('Usuário B tentando acessar documento do Usuário A → 404 NOT_FOUND (BOLA impedido)', async () => {
    // Banco retorna null quando filtrado por createdById: 'user-b'
    (prisma.document.findFirst as Mock).mockImplementation((args) => {
      if (args.where.id === docId && args.where.createdById === 'user-b') return null;
      if (args.where.id === docId && args.where.createdById === 'user-a') return makeDoc(docId, 'user-a');
      return null;
    });

    const res = await app.inject({
      method: 'GET',
      url: `/documents/${docId}`,
      headers: { authorization: `Bearer ${tokenUserB}` },
    });

    // Política 404 estrita: não revela a existência do documento a terceiros
    expect(res.statusCode).toBe(404);
    const body = JSON.parse(res.body);
    expect(body.error).toBe('NOT_FOUND');
  });

  it('Usuário A acessando seu próprio documento → 200 OK', async () => {
    (prisma.document.findFirst as Mock).mockResolvedValue(makeDoc(docId, 'user-a'));

    const res = await app.inject({
      method: 'GET',
      url: `/documents/${docId}`,
      headers: { authorization: `Bearer ${tokenUserA}` },
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.id).toBe(docId);
  });

  it('Reviewer acessando documento de qualquer usuário do tenant → 200 OK', async () => {
    (prisma.document.findFirst as Mock).mockResolvedValue(makeDoc(docId, 'user-a'));

    const res = await app.inject({
      method: 'GET',
      url: `/documents/${docId}`,
      headers: { authorization: `Bearer ${tokenReviewer}` },
    });

    expect(res.statusCode).toBe(200);
  });

  it('Admin acessando documento de qualquer usuário do tenant → 200 OK', async () => {
    (prisma.document.findFirst as Mock).mockResolvedValue(makeDoc(docId, 'user-a'));

    const res = await app.inject({
      method: 'GET',
      url: `/documents/${docId}`,
      headers: { authorization: `Bearer ${tokenAdmin}` },
    });

    expect(res.statusCode).toBe(200);
  });
});
