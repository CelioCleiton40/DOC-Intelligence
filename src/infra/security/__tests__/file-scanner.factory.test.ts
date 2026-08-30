/**
 * @fileoverview Testes unitários para a fábrica de scanner anti-malware e validação fail-fast.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createFileScanner } from '../file-scanner.factory';
import { NoopFileScanner } from '../noop-file-scanner';

describe('FileScanner Factory & Fail-Fast', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('retorna NoopFileScanner em ambiente de desenvolvimento', () => {
    process.env.NODE_ENV = 'development';
    process.env.FILE_SCANNER = 'noop';

    const scanner = createFileScanner();
    expect(scanner).toBeInstanceOf(NoopFileScanner);
  });

  it('retorna NoopFileScanner em ambiente de teste', () => {
    process.env.NODE_ENV = 'test';
    process.env.FILE_SCANNER = 'noop';

    const scanner = createFileScanner();
    expect(scanner).toBeInstanceOf(NoopFileScanner);
  });

  it('lança erro fatal em produção se FILE_SCANNER for noop (Fail-Fast)', () => {
    process.env.NODE_ENV = 'production';
    process.env.FILE_SCANNER = 'noop';

    expect(() => createFileScanner()).toThrowError(
      /NoopFileScanner não é permitido em ambiente de produção/
    );
  });

  it('lança erro para tipo de scanner desconhecido', () => {
    process.env.FILE_SCANNER = 'unknown-scanner-engine';

    expect(() => createFileScanner()).toThrowError(
      /Scanner de arquivos desconhecido/
    );
  });
});
