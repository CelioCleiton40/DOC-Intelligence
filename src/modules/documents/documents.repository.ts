import prisma from '../../infra/database/client';
import type { DocumentStatus } from '@prisma/client';

/**
 * Acesso ao banco de dados para o módulo de documentos.
 * Apenas SQL/Prisma aqui — sem regras de negócio.
 */
export class DocumentsRepository {
  async findByHash(sha256Hash: string) {
    return prisma.document.findUnique({
      where: { sha256Hash },
    });
  }

  async create(data: {
    originalFilename: string;
    sha256Hash: string;
    mimeType: string;
    fileSizeBytes: number;
    storagePath: string;
    tenantId?: string;
    createdById?: string;
  }) {
    return prisma.document.create({
      data: {
        ...data,
        tenantId: data.tenantId ?? 'default-tenant',
        createdById: data.createdById ?? 'system',
        status: 'UPLOADED',
      },
    });
  }

  async findById(
    id: string,
    filter?: { tenantId?: string; createdById?: string }
  ) {
    const where: Record<string, unknown> = { id };
    if (filter?.tenantId) where.tenantId = filter.tenantId;
    if (filter?.createdById) where.createdById = filter.createdById;

    return prisma.document.findFirst({
      where,
      include: { processingResult: true },
    });
  }

  async updateStatus(id: string, status: DocumentStatus) {
    return prisma.document.update({
      where: { id },
      data: { status },
    });
  }

  async listDocuments(options: {
    tenantId?: string;
    createdById?: string;
    status?: DocumentStatus;
    page: number;
    limit: number;
  }) {
    const { tenantId, createdById, status, page, limit } = options;
    const where: Record<string, unknown> = {};
    if (tenantId) where.tenantId = tenantId;
    if (createdById) where.createdById = createdById;
    if (status) where.status = status;

    const skip = (page - 1) * limit;

    const [data, total] = await prisma.$transaction([
      prisma.document.findMany({
        where,
        include: { processingResult: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.document.count({ where }),
    ]);

    return { data, total };
  }
}

export const documentsRepository = new DocumentsRepository();
