/**
 * @fileoverview Configuração da instância Fastify com segurança OWASP e OpenAPI.
 *
 * Plugins: Helmet, CORS, JWT, RateLimit, Multipart, Swagger e ErrorHandler.
 *
 * @module app
 */

import Fastify from 'fastify';
import multipart from '@fastify/multipart';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import jwt from '@fastify/jwt';
import rateLimit from '@fastify/rate-limit';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { JWT_CONFIG } from './infra/security/jwt.config';
import { swaggerOptions, swaggerUiOptions } from './infra/swagger/swagger.config';
import { documentRoutes } from './modules/documents/documents.routes';
import { reviewRoutes } from './modules/review/review.routes';
import { monitoringRoutes } from './modules/monitoring/monitoring.routes';
import { frontendRoutes } from './modules/frontend/frontend.routes';
import { AppError } from './shared/errors/app.error';
import { logSecurityEvent } from './shared/utils/security-logger';
import logger from './shared/utils/logger';

export async function buildApp() {
  const app = Fastify({ logger: false });

  // 1. Security Headers (Helmet)
  await app.register(helmet, {
    contentSecurityPolicy: process.env.NODE_ENV === 'production',
  });

  // 2. CORS Restritivo
  await app.register(cors, {
    origin: process.env.CORS_ORIGINS?.split(',').map((o) => o.trim()) ?? false,
    methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
  });

  // 3. Autenticação JWT
  await app.register(jwt as any, {
    secret: JWT_CONFIG.secret,
    sign: {
      issuer: JWT_CONFIG.issuer,
      audience: JWT_CONFIG.audience,
      expiresIn: JWT_CONFIG.expiresIn,
    },
    verify: {
      issuer: JWT_CONFIG.issuer,
      audience: JWT_CONFIG.audience,
    },
  });

  // 4. Rate Limiting por Usuário autenticado ou IP
  await app.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
    keyGenerator: (req) => {
      const auth = req.headers.authorization;
      if (auth && auth.startsWith('Bearer ')) {
        const decoded = app.jwt.decode<{ sub?: string }>(auth.slice(7));
        if (decoded?.sub) return decoded.sub;
      }
      return req.ip;
    },
    errorResponseBuilder: (_req, context) => ({
      statusCode: 429,
      error: 'RATE_LIMIT_EXCEEDED',
      message: `Taxa limite de requisições excedida. Tente novamente em ${context.after}`,
    }),
  });

  // 5. Documentação OpenAPI 3.0 / Swagger
  if (process.env.NODE_ENV !== 'production' || process.env.ENABLE_SWAGGER === 'true') {
    await app.register(swagger, swaggerOptions);
    await app.register(swaggerUi, swaggerUiOptions);
  }

  // 6. Multipart Upload Limits
  await app.register(multipart, {
    limits: {
      fileSize: parseInt(process.env.MAX_FILE_SIZE_BYTES ?? '20971520', 10),
      files: 20,
    },
  });

  // ─── Rotas ──────────────────────────────────────────────────────────────────
  app.get('/health', async () => ({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'doc-intelligence',
  }));

  await app.register(documentRoutes, { prefix: '/documents' });
  await app.register(reviewRoutes, { prefix: '/review' });
  await app.register(monitoringRoutes, { prefix: '/monitoring' });
  await app.register(frontendRoutes);

  // ─── Global Error Handler ────────────────────────────────────────────────────
  app.setErrorHandler((error, request, reply) => {
    const user = request.user as { sub?: string } | undefined;

    if (error instanceof AppError) {
      if (error.statusCode === 401 || error.statusCode === 403) {
        logSecurityEvent({
          event: 'ACCESS_DENIED',
          userId: user?.sub,
          ip: request.ip,
          reason: error.message,
        });
      }
      return reply.status(error.statusCode).send({ error: error.code, message: error.message });
    }

    if (error.statusCode === 401 || error.code?.startsWith('FST_JWT_')) {
      logSecurityEvent({ event: 'AUTH_FAILURE', ip: request.ip, reason: error.message });
      return reply.status(401).send({ error: 'UNAUTHORIZED', message: error.message });
    }

    if (error.statusCode === 403) {
      logSecurityEvent({ event: 'ACCESS_DENIED', ip: request.ip, reason: error.message });
      return reply.status(403).send({ error: 'FORBIDDEN', message: error.message });
    }

    if (error.statusCode === 429) {
      logSecurityEvent({ event: 'RATE_LIMIT_EXCEEDED', ip: request.ip, userId: user?.sub });
      return reply.status(429).send({ error: 'RATE_LIMIT_EXCEEDED', message: error.message });
    }

    if (error.statusCode === 413) {
      return reply.status(413).send({ error: 'FILE_TOO_LARGE', message: 'Arquivo excede 20MB' });
    }

    logger.error({ msg: 'Erro interno não tratado', error: error.message, code: error.code });
    return reply.status(500).send({ error: 'INTERNAL_ERROR', message: 'Erro interno do servidor' });
  });

  return app;
}
