/**
 * @fileoverview Testes unitários para validação de Magic Bytes binários reais.
 */

import { describe, it, expect } from 'vitest';
import { detectMimeFromBuffer, validateMagicBytes } from '../magic-bytes';

describe('Magic Bytes Validator', () => {
  it('detecta JPEG autêntico (FF D8 FF)', () => {
    const buffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    expect(detectMimeFromBuffer(buffer)).toBe('image/jpeg');
  });

  it('detecta PNG autêntico (89 50 4E 47 0D 0A 1A 0A)', () => {
    const buffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    expect(detectMimeFromBuffer(buffer)).toBe('image/png');
  });

  it('detecta PDF autêntico (%PDF / 25 50 44 46)', () => {
    const buffer = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
    expect(detectMimeFromBuffer(buffer)).toBe('application/pdf');
  });

  it('detecta WebP autêntico (RIFF....WEBP)', () => {
    const riff = Buffer.from('RIFF');
    const size = Buffer.from([0x24, 0x00, 0x00, 0x00]);
    const webp = Buffer.from('WEBP');
    const buffer = Buffer.concat([riff, size, webp]);

    expect(detectMimeFromBuffer(buffer)).toBe('image/webp');
  });

  it('retorna null para buffer vazio ou menor que 4 bytes', () => {
    expect(detectMimeFromBuffer(Buffer.from([]))).toBeNull();
    expect(detectMimeFromBuffer(Buffer.from([0x01, 0x02]))).toBeNull();
  });

  it('retorna null para executável ou formato desconhecido (MZ / ELF)', () => {
    const buffer = Buffer.from([0x4d, 0x5a, 0x90, 0x00]); // MZ PE header
    expect(detectMimeFromBuffer(buffer)).toBeNull();
  });

  it('validateMagicBytes aceita arquivo com MIME coincidente', () => {
    const jpegBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
    const result = validateMagicBytes(jpegBuffer, 'image/jpeg');
    expect(result.valid).toBe(true);
    expect(result.detectedMime).toBe('image/jpeg');
  });

  it('validateMagicBytes rejeita assinatura divergente do MIME declarado', () => {
    const pngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const result = validateMagicBytes(pngBuffer, 'image/jpeg');
    expect(result.valid).toBe(false);
    expect(result.detectedMime).toBe('image/png');
    expect(result.error).toContain('Assinatura binária incompatível');
  });

  it('validateMagicBytes rejeita buffer corrompido ou desconhecido', () => {
    const invalidBuffer = Buffer.from([0x00, 0x11, 0x22, 0x33]);
    const result = validateMagicBytes(invalidBuffer, 'image/jpeg');
    expect(result.valid).toBe(false);
    expect(result.error).toContain('Formato de arquivo inválido');
  });
});
