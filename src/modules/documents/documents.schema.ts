import { z } from 'zod';

/**
 * Schemas Zod para validação dos inputs da API de documentos.
 */

export const ListDocumentsQuerySchema = z.object({
  status: z
    .enum([
      'UPLOADED',
      'DUPLICATE',
      'PENDING_PROCESSING',
      'PROCESSING',
      'APPROVED',
      'UNDER_REVIEW',
      'REJECTED',
      'FAILED',
    ])
    .optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type ListDocumentsQuery = z.infer<typeof ListDocumentsQuerySchema>;

export const DocumentIdParamSchema = z.object({
  id: z.string().uuid('ID de documento inválido'),
});

export type DocumentIdParam = z.infer<typeof DocumentIdParamSchema>;
