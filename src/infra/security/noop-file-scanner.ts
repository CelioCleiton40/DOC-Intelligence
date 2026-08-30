/**
 * @fileoverview Scanner de arquivo no-op para ambientes de desenvolvimento e testes.
 *
 * @module infra/security/noop-file-scanner
 */

import type { FileScanner, ScanResult } from './file-scanner.interface';

export class NoopFileScanner implements FileScanner {
  async scanBuffer(_buffer: Buffer, _filename: string): Promise<ScanResult> {
    return {
      isSafe: true,
      scannerEngine: 'noop-development-scanner',
    };
  }
}
