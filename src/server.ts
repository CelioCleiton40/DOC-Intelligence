/**
 * @fileoverview Ponto de entrada do servidor HTTP com validação Fail-Fast.
 *
 * Em produção, valida a presença de segredos obrigatórios e scanner ativo.
 *
 * @module server
 */

import { buildApp } from './app';
import logger from './shared/utils/logger';
import './modules/processing/processing.worker';

const PORT = parseInt(process.env.PORT ?? '3000', 10);
const HOST = process.env.HOST ?? '0.0.0.0';

function validateProductionEnvironment(): void {
  if (process.env.NODE_ENV !== 'production') return;

  const errors: string[] = [];

  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.includes('do-not-use')) {
    errors.push('JWT_SECRET obrigatório e não pode ser valor default em produção.');
  }

  if (!process.env.POSTGRES_PASSWORD || process.env.POSTGRES_PASSWORD === 'docpass') {
    errors.push('POSTGRES_PASSWORD seguro obrigatório em produção.');
  }

  if (!process.env.FILE_SCANNER || process.env.FILE_SCANNER === 'noop') {
    errors.push('FILE_SCANNER de produção (ex: clamav) obrigatório em produção.');
  }

  if (errors.length > 0) {
    logger.error({ msg: 'Falha de segurança no startup (Fail-Fast)', errors });
    throw new Error(`Startup abortado por motivos de segurança:\n- ${errors.join('\n- ')}`);
  }
}

async function main() {
  try {
    validateProductionEnvironment();
    const app = await buildApp();
    const address = await app.listen({ port: PORT, host: HOST });
    logger.info({ msg: 'DOC Intelligence iniciado com sucesso', address });
  } catch (error) {
    logger.error({
      msg: 'Falha fatal ao iniciar servidor',
      error: error instanceof Error ? error.message : String(error),
    });
    process.exit(1);
  }
}

process.on('SIGTERM', () => {
  logger.info({ msg: 'SIGTERM recebido — encerrando graciosamente' });
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info({ msg: 'SIGINT recebido — encerrando graciosamente' });
  process.exit(0);
});

main();
