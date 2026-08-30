import crypto from 'crypto';
import { Readable } from 'stream';

/**
 * Calcula o hash SHA-256 de um buffer ou stream de arquivo.
 *
 * O hash é usado para detecção de duplicatas exatas.
 * Limitação conhecida: dois arquivos com o mesmo conteúdo físico
 * mas fotografados de ângulos diferentes produzirão hashes distintos.
 * Ver ADR-004.
 */
export async function computeSHA256FromBuffer(buffer: Buffer): Promise<string> {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export async function computeSHA256FromStream(
  stream: Readable
): Promise<{ hash: string; buffer: Buffer }> {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const chunks: Buffer[] = [];

    stream.on('data', (chunk: Buffer) => {
      hash.update(chunk);
      chunks.push(chunk);
    });

    stream.on('end', () => {
      resolve({
        hash: hash.digest('hex'),
        buffer: Buffer.concat(chunks),
      });
    });

    stream.on('error', reject);
  });
}
