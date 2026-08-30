import { PrismaClient } from '@prisma/client';
import logger from '../../shared/utils/logger';

declare global {
  // Evita múltiplas instâncias do PrismaClient no modo de desenvolvimento
  // com hot-reload (tsx watch).
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

const prisma: PrismaClient =
  global.__prisma ??
  new PrismaClient({
    log: [
      { level: 'warn', emit: 'event' },
      { level: 'error', emit: 'event' },
    ],
  });

if (process.env.NODE_ENV !== 'production') {
  global.__prisma = prisma;
}

prisma.$on('warn', (e) => {
  logger.warn({ msg: 'Prisma warning', warning: e.message });
});

prisma.$on('error', (e) => {
  logger.error({ msg: 'Prisma error', error: e.message });
});

export default prisma;
