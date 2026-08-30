/**
 * @fileoverview Testes unitários para o utilitário de hash SHA-256.
 *
 * Verifica as propriedades fundamentais do hash que sustentam a
 * deduplicação de documentos (ADR-004):
 * - Determinismo: mesmo input → mesmo output
 * - Sensibilidade: qualquer mudança no conteúdo produz hash diferente
 * - Formato: hexadecimal de 64 caracteres (SHA-256 padrão)
 */

import { describe, it, expect } from 'vitest';
import { Readable } from 'stream';
import { computeSHA256FromBuffer, computeSHA256FromStream } from '../../utils/hash';

describe('computeSHA256FromBuffer', () => {
  it('produz hash determinístico para o mesmo buffer', async () => {
    const buffer = Buffer.from('conteudo-de-teste');
    const hash1 = await computeSHA256FromBuffer(buffer);
    const hash2 = await computeSHA256FromBuffer(buffer);

    expect(hash1).toBe(hash2);
  });

  it('produz hashes distintos para buffers diferentes', async () => {
    const bufferA = Buffer.from('documento-a');
    const bufferB = Buffer.from('documento-b');

    const hashA = await computeSHA256FromBuffer(bufferA);
    const hashB = await computeSHA256FromBuffer(bufferB);

    expect(hashA).not.toBe(hashB);
  });

  it('retorna string hexadecimal de 64 caracteres (SHA-256)', async () => {
    const hash = await computeSHA256FromBuffer(Buffer.from('qualquer-conteudo'));

    expect(hash).toMatch(/^[a-f0-9]{64}$/);
  });

  it('detecta alteração de um único byte', async () => {
    const original = Buffer.from([0x01, 0x02, 0x03]);
    const alterado = Buffer.from([0x01, 0x02, 0x04]); // último byte diferente

    const h1 = await computeSHA256FromBuffer(original);
    const h2 = await computeSHA256FromBuffer(alterado);

    expect(h1).not.toBe(h2);
  });

  it('processa buffer vazio sem erro', async () => {
    const hash = await computeSHA256FromBuffer(Buffer.alloc(0));

    // SHA-256 do conteúdo vazio é sempre este valor fixo
    expect(hash).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  });

  it('produz o mesmo hash que dois uploads do arquivo idêntico produziria', async () => {
    // Simula o fato c do enunciado: o mesmo arquivo enviado duas vezes
    const conteudoDoArquivo = Buffer.from('PDF simulado com conteúdo fixo');

    const hashPrimeiro = await computeSHA256FromBuffer(conteudoDoArquivo);
    const hashSegundo = await computeSHA256FromBuffer(conteudoDoArquivo);

    expect(hashPrimeiro).toBe(hashSegundo);
  });
});

describe('computeSHA256FromStream', () => {
  it('calcula hash e buffer corretamente a partir de um Readable stream', async () => {
    const data = 'conteudo-do-stream';
    const stream = Readable.from([Buffer.from('conteudo-'), Buffer.from('do-stream')]);

    const { hash, buffer } = await computeSHA256FromStream(stream);

    expect(buffer.toString()).toBe(data);
    expect(hash).toBe(await computeSHA256FromBuffer(Buffer.from(data)));
  });
});

