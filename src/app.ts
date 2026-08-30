import Fastify from 'fastify';
import multipart from '@fastify/multipart';
import cors from '@fastify/cors';
import logger from './shared/utils/logger';
import { documentsRoutes } from './modules/documents/documents.routes';
import { reviewRoutes } from './modules/review/review.routes';
import { monitoringRoutes } from './modules/monitoring/monitoring.routes';
import { AppError, UnauthorizedError } from './shared/errors/app.error';

/**
 * Cria e configura a instância do Fastify.
 *
 * Separado do server.ts para facilitar testes (importar buildApp sem listen).
 */
export async function buildApp() {
  const app = Fastify({
    logger: false, // Usamos pino diretamente para controle de redação (ADR-008)
  });

  // ─── Plugins ────────────────────────────────────────────────────────────────
  await app.register(cors, {
    // CORS restritivo: sistema interno, não navegador público
    origin: process.env.ALLOWED_ORIGINS?.split(',') ?? false,
  });

  await app.register(multipart, {
    limits: {
      fileSize: parseInt(process.env.MAX_FILE_SIZE_BYTES ?? '20971520', 10),
      files: 20, // Máximo de 20 arquivos por requisição
    },
  });

  // ─── Middleware de autenticação por API Key ─────────────────────────────────
  // PLACEHOLDER MVP: API key simples em header X-API-Key.
  // Solução real para sistemas internos: OAuth 2.0 client credentials ou mTLS.
  // Documentado como risco conhecido — ver .env.example e ADR pendente.
  const expectedApiKey = process.env.API_KEY;
  if (expectedApiKey && expectedApiKey !== 'change-me-before-production') {
    app.addHook('preHandler', async (request, reply) => {
      // Health checks internos não requerem autenticação
      if (request.url === '/health') return;

      const apiKey = request.headers['x-api-key'];
      if (apiKey !== expectedApiKey) {
        const err = new UnauthorizedError();
        return reply.status(err.statusCode).send({
          error: err.code,
          message: err.message,
        });
      }
    });
  } else {
    logger.warn({
      msg: 'API_KEY não configurada ou usando valor padrão — autenticação desabilitada. NÃO use em produção.',
    });
  }

  // ─── Rotas de sistema ───────────────────────────────────────────────────────
  app.get('/health', async () => ({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'doc-intelligence',
  }));

  // ─── Módulos ────────────────────────────────────────────────────────────────
  await app.register(documentsRoutes, { prefix: '/documents' });
  await app.register(reviewRoutes, { prefix: '/review' });
  await app.register(monitoringRoutes, { prefix: '/monitoring' });

  // ─── Handler global de erros ────────────────────────────────────────────────
  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        error: error.code,
        message: error.message,
      });
    }

    // Erro de multipart (arquivo muito grande, etc.)
    if (error.statusCode === 413) {
      return reply.status(413).send({
        error: 'FILE_TOO_LARGE',
        message: 'Arquivo excede o tamanho máximo permitido',
      });
    }

    logger.error({
      msg: 'Erro não tratado',
      error: error.message,
      code: error.code,
      statusCode: error.statusCode,
    });

    return reply.status(500).send({
      error: 'INTERNAL_ERROR',
      message: 'Erro interno do servidor',
    });
  });

  return app;
}
