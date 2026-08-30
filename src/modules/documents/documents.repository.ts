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
  }) {
    return prisma.document.create({
      data: {
        ...data,
        status: 'UPLOADED',
      },
    });
  }

  async findById(id: string) {
    return prisma.document.findUnique({
      where: { id },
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
    status?: DocumentStatus;
    page: number;
    limit: number;
  }) {
    const { status, page, limit } = options;
    const where = status ? { status } : {};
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
