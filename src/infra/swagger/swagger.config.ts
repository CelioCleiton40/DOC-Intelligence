/**
 * @fileoverview Configurações OpenAPI 3.0 e Swagger UI para documentação viva da API.
 *
 * @module infra/swagger/swagger.config
 */

import type { FastifyDynamicSwaggerOptions } from '@fastify/swagger';
import type { FastifySwaggerUiOptions } from '@fastify/swagger-ui';

export const swaggerOptions: FastifyDynamicSwaggerOptions = {
  openapi: {
    openapi: '3.0.3',
    info: {
      title: 'DOC Intelligence API',
      description:
        'API de inteligência documental para classificação, extração, deduplicação e revisão humana.',
      version: '1.0.0',
      contact: {
        name: 'Célio Cleiton — Engenharia de Software',
        url: 'https://github.com/CelioCleiton40/DOC-Intelligence',
      },
    },
    servers: [{ url: 'http://localhost:3000', description: 'Servidor Local de Desenvolvimento' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Insira o token JWT gerado (Bearer <token>) para autenticação.',
        },
      },
    },
    security: [{ bearerAuth: [] }],
    tags: [
      { name: 'Documentos', description: 'Upload, deduplicação e consultas' },
      { name: 'Revisão Humana', description: 'Fila de conferência com locking pessimista' },
      { name: 'Monitoramento', description: 'Métricas operacionais da fila (Admin)' },
      { name: 'Health', description: 'Health check do serviço' },
    ],
  },
};

export const swaggerUiOptions: FastifySwaggerUiOptions = {
  routePrefix: '/docs',
  uiConfig: {
    docExpansion: 'list',
    deepLinking: true,
  },
  staticCSP: true,
  transformStaticCSP: (header) => header,
};
