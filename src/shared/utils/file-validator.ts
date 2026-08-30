/**
 * Validação de arquivos na borda da API.
 *
 * Contexto (fato b do enunciado): arquivos chegam sem nenhuma validação do
 * lado do remetente — câmera de celular, WhatsApp, nomes aleatórios.
 * A validação acontece aqui, antes de qualquer persistência.
 */

const ALLOWED_MIME_TYPES_DEFAULT = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
];

const MAX_FILE_SIZE_DEFAULT = 20 * 1024 * 1024; // 20 MB

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

import { validateMagicBytes } from './magic-bytes';

export function validateFile(
  filename: string,
  mimeType: string,
  sizeBytes: number,
  options?: {
    allowedMimeTypes?: string[];
    maxFileSizeBytes?: number;
    buffer?: Buffer;
  }
): FileValidationResult {
  const allowedMimes =
    options?.allowedMimeTypes ??
    (process.env.ALLOWED_MIME_TYPES
      ? process.env.ALLOWED_MIME_TYPES.split(',').map((m) => m.trim())
      : ALLOWED_MIME_TYPES_DEFAULT);

  const maxSize =
    options?.maxFileSizeBytes ??
    (process.env.MAX_FILE_SIZE_BYTES
      ? parseInt(process.env.MAX_FILE_SIZE_BYTES, 10)
      : MAX_FILE_SIZE_DEFAULT);

  if (!filename || filename.trim().length === 0) {
    return { valid: false, error: 'Nome de arquivo inválido' };
  }

  if (!allowedMimes.includes(mimeType)) {
    return {
      valid: false,
      error: `Tipo de arquivo não permitido: ${mimeType}. Tipos aceitos: ${allowedMimes.join(', ')}`,
    };
  }

  if (sizeBytes > maxSize) {
    return {
      valid: false,
      error: `Arquivo muito grande: ${sizeBytes} bytes. Máximo permitido: ${maxSize} bytes`,
    };
  }

  // Validação em profundidade: Magic Bytes (assinatura binária real)
  if (options?.buffer) {
    const magicValidation = validateMagicBytes(options.buffer, mimeType);
    if (!magicValidation.valid) {
      return { valid: false, error: magicValidation.error };
    }
  }

  return { valid: true };
}

/**
 * Sanitiza o nome original do arquivo para armazenamento seguro.
 * Remove caracteres especiais, mantém apenas alfanumérico, traços e pontos.
 * O nome original completo é preservado no banco de dados.
 */
export function sanitizeFilename(filename: string): string {
  const ext = filename.split('.').pop() ?? '';
  const base = filename
    .replace(/\.[^.]+$/, '') // remove extensão
    .replace(/[^a-zA-Z0-9-_]/g, '_') // substitui caracteres especiais
    .substring(0, 100); // limita tamanho
  return ext ? `${base}.${ext}` : base;
}
