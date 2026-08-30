/**
 * @fileoverview Validador de assinaturas binárias (Magic Bytes) para arquivos.
 *
 * Garante defesa em profundidade: não confia apenas na extensão ou no
 * Content-Type declarado pelo remetente (fato b do enunciado).
 *
 * @module shared/utils/magic-bytes
 */

export interface MagicByteValidationResult {
  valid: boolean;
  detectedMime?: string;
  error?: string;
}

/**
 * Detecta o tipo MIME real inspecionando os primeiros bytes do buffer.
 *
 * @param buffer - Buffer do arquivo a ser inspecionado
 * @returns MIME type detectado ou null se desconhecido
 */
export function detectMimeFromBuffer(buffer: Buffer): string | null {
  if (!buffer || buffer.length < 4) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // PDF: 25 50 44 46 (%PDF)
  if (buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46) {
    return 'application/pdf';
  }

  // WebP: RIFF (bytes 0..3) e WEBP (bytes 8..11)
  if (
    buffer.length >= 12 &&
    buffer.toString('utf8', 0, 4) === 'RIFF' &&
    buffer.toString('utf8', 8, 12) === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

/**
 * Valida se os magic bytes do buffer correspondem ao MIME type declarado.
 *
 * @param buffer - Conteúdo binário do arquivo
 * @param declaredMime - MIME type informado no cabeçalho multipart
 * @returns Resultado da validação
 */
export function validateMagicBytes(
  buffer: Buffer,
  declaredMime: string
): MagicByteValidationResult {
  const detectedMime = detectMimeFromBuffer(buffer);

  if (!detectedMime) {
    return {
      valid: false,
      error: 'Formato de arquivo inválido ou não suportado (assinatura binária desconhecida)',
    };
  }

  if (detectedMime !== declaredMime) {
    return {
      valid: false,
      detectedMime,
      error: `Assinatura binária incompatível: declarado "${declaredMime}", detectado "${detectedMime}"`,
    };
  }

  return { valid: true, detectedMime };
}
