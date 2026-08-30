import { buildApp } from './app';
import logger from './shared/utils/logger';

// Importa o worker — inicializa junto com o servidor para o MVP.
// Em produção com alto volume, o worker pode ser um processo separado
// (diferente container/instância) — a fila BullMQ faz o desacoplamento.
import './modules/processing/processing.worker';

const PORT = parseInt(process.env.PORT ?? '3000', 10);
const HOST = process.env.HOST ?? '0.0.0.0';

async function main() {
  try {
    const app = await buildApp();
    const address = await app.listen({ port: PORT, host: HOST });
    logger.info({ msg: 'DOC Intelligence iniciado', address });
  } catch (error) {
    logger.error({
      msg: 'Falha ao iniciar servidor',
      error: error instanceof Error ? error.message : String(error),
    });
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info({ msg: 'SIGTERM recebido — encerrando graciosamente' });
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info({ msg: 'SIGINT recebido — encerrando graciosamente' });
  process.exit(0);
});

main();
