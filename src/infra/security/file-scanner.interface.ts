/**
 * @fileoverview Interface de abstração para scanner de antivírus e malware.
 *
 * Desacopla o domínio da implementação de varredura (ex: ClamAV em produção,
 * Noop em desenvolvimento/testes).
 *
 * @module infra/security/file-scanner.interface
 */

export interface ScanResult {
  isSafe: boolean;
  threatName?: string;
  scannerEngine: string;
}

export interface FileScanner {
  /**
   * Executa varredura de segurança contra vírus/malware em um buffer.
   *
   * @param buffer - Conteúdo binário do arquivo
   * @param filename - Nome original do arquivo para log de contexto
   */
  scanBuffer(buffer: Buffer, filename: string): Promise<ScanResult>;
}
