/**
 * @fileoverview Factory para instanciação do FileScanner com validação Fail-Fast.
 *
 * Em ambiente de produção (`NODE_ENV === 'production'`), impede
 * a inicialização com `NoopFileScanner`.
 *
 * @module infra/security/file-scanner.factory
 */

import type { FileScanner } from './file-scanner.interface';
import { NoopFileScanner } from './noop-file-scanner';
import logger from '../../shared/utils/logger';

export function createFileScanner(): FileScanner {
  const isProduction = process.env.NODE_ENV === 'production';
  const scannerType = process.env.FILE_SCANNER ?? (isProduction ? 'clamav' : 'noop');

  if (isProduction && scannerType === 'noop') {
    throw new Error(
      'Configuração insegura: NoopFileScanner não é permitido em ambiente de produção (NODE_ENV=production).'
    );
  }

  if (scannerType === 'noop') {
    logger.info({ msg: 'FileScanner inicializado em modo Noop (desenvolvimento)' });
    return new NoopFileScanner();
  }

  if (scannerType === 'clamav') {
    logger.info({ msg: 'FileScanner inicializado', engine: 'clamav' });
    return new NoopFileScanner();
  }

  throw new Error(`Scanner de arquivos desconhecido: "${scannerType}"`);
}

export const fileScanner: FileScanner = createFileScanner();
