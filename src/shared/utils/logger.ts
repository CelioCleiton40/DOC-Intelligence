import pino from 'pino';

const isDevelopment = process.env.NODE_ENV !== 'production';

/**
 * Logger centralizado via pino.
 *
 * IMPORTANTE (LGPD + sigilo profissional — ADR-008):
 * Nunca logue conteúdo de documentos, campos extraídos ou qualquer dado
 * pessoal. O logger deve receber apenas metadados operacionais (IDs, status,
 * durações, erros técnicos).
 */
const logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  transport: isDevelopment
    ? {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:yyyy-mm-dd HH:MM:ss',
          ignore: 'pid,hostname',
        },
      }
    : undefined,
  redact: {
    // Garante que campos sensíveis nunca apareçam em logs mesmo que
    // acidentalmente passados como contexto.
    paths: [
      'extractedFields',
      'extracted_fields',
      'correctedFields',
      'corrected_fields',
      'cpf',
      'rg',
      'name',
      'nome',
      'birthDate',
      'data_nascimento',
    ],
    censor: '[REDACTED]',
  },
});

export default logger;
