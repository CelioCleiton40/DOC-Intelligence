import { PrismaClient } from '@prisma/client';
import logger from '../../shared/utils/logger';

declare global {
  // Evita múltiplas instâncias do PrismaClient no modo de desenvolvimento
  // com hot-reload (tsx watch).
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

// Prisma 5: logs via stdout para evitar conflitos de tipagem com $on
const prisma: PrismaClient =
  global.__prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === 'development'
        ? ['warn', 'error']
        : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  global.__prisma = prisma;
}

// Aviso de conexão — verificado no startup
prisma.$connect().catch((err: Error) => {
  logger.error({ msg: 'Falha ao conectar ao banco de dados', error: err.message });
});

export default prisma;
