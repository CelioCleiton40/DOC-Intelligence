/**
 * @fileoverview Testes unitários para validação de arquivos.
 *
 * O sistema recebe arquivos sem qualquer validação do lado do remetente
 * (fato b do enunciado). Estes testes garantem que a barreira de validação
 * na borda da API funciona corretamente para todos os casos de borda.
 */

import { describe, it, expect } from 'vitest';
import { validateFile, sanitizeFilename } from '../../utils/file-validator';

// ─── validateFile ─────────────────────────────────────────────────────────────

describe('validateFile', () => {
  const MAX_SIZE = 20 * 1024 * 1024; // 20 MB

  it('aceita JPEG válido dentro do limite de tamanho', () => {
    const result = validateFile('foto.jpg', 'image/jpeg', 1024 * 1024);
    expect(result.valid).toBe(true);
  });

  it('aceita PNG válido', () => {
    const result = validateFile('doc.png', 'image/png', 500_000);
    expect(result.valid).toBe(true);
  });

  it('aceita PDF válido', () => {
    const result = validateFile('contrato.pdf', 'application/pdf', 2 * 1024 * 1024);
    expect(result.valid).toBe(true);
  });

  it('rejeita MIME type não permitido (ex: video/mp4)', () => {
    const result = validateFile('video.mp4', 'video/mp4', 1024);
    expect(result.valid).toBe(false);
    expect(result.error).toContain('não permitido');
  });

  it('rejeita MIME type disfarçado (extensão jpg mas MIME errado)', () => {
    // Fato b: remetente pode enviar qualquer coisa com qualquer nome
    const result = validateFile('foto.jpg', 'application/x-executable', 1024);
    expect(result.valid).toBe(false);
  });

  it('rejeita arquivo acima do tamanho máximo', () => {
    const result = validateFile('grande.pdf', 'application/pdf', MAX_SIZE + 1);
    expect(result.valid).toBe(false);
    expect(result.error).toContain('muito grande');
  });

  it('aceita arquivo exatamente no limite de tamanho', () => {
    const result = validateFile('exato.jpg', 'image/jpeg', MAX_SIZE);
    expect(result.valid).toBe(true);
  });

  it('rejeita nome de arquivo vazio', () => {
    const result = validateFile('', 'image/jpeg', 1024);
    expect(result.valid).toBe(false);
  });

  it('usa limite e tipos personalizados quando fornecidos via options', () => {
    const result = validateFile('doc.jpg', 'image/jpeg', 500, {
      allowedMimeTypes: ['image/jpeg'],
      maxFileSizeBytes: 100, // 100 bytes — arquivo de 500 bytes deve falhar
    });
    expect(result.valid).toBe(false);
    expect(result.error).toContain('muito grande');
  });
});

// ─── sanitizeFilename ─────────────────────────────────────────────────────────

describe('sanitizeFilename', () => {
  it('remove espaços e caracteres especiais típicos do WhatsApp', () => {
    // Fato b: nomes como "WhatsApp Image 2026-08-11 at 09.12.33.jpeg"
    const sanitized = sanitizeFilename('WhatsApp Image 2026-08-11 at 09.12.33.jpeg');
    expect(sanitized).not.toContain(' ');
    expect(sanitized).toMatch(/^[a-zA-Z0-9._-]+$/);
  });

  it('mantém a extensão original', () => {
    const sanitized = sanitizeFilename('meu documento.pdf');
    expect(sanitized.endsWith('.pdf')).toBe(true);
  });

  it('limita o nome a 100 caracteres + extensão', () => {
    const nomeGigante = 'a'.repeat(200) + '.jpg';
    const sanitized = sanitizeFilename(nomeGigante);
    expect(sanitized.length).toBeLessThanOrEqual(104); // 100 + '.jpg'
  });

  it('trata arquivo sem extensão', () => {
    const sanitized = sanitizeFilename('arquivo_sem_extensao');
    expect(sanitized).toBeTruthy();
    expect(sanitized).not.toContain('undefined');
  });
});
