/**
 * @fileoverview Testes unitários para o StubAIProvider.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { StubAIProvider } from '../ai.stub.provider';

describe('StubAIProvider', () => {
  let provider: StubAIProvider;

  beforeEach(() => {
    provider = new StubAIProvider();
    // Substitui sleep para execução instantânea dos testes
    vi.spyOn(provider as any, 'sleep').mockResolvedValue(undefined);
  });

  it('analisa documento e retorna estrutura completa de resultado', async () => {
    const result = await provider.analyzeDocument(
      Buffer.from('fake-image-bytes'),
      'image/jpeg',
      'doc.jpg'
    );

    expect(result).toHaveProperty('documentType');
    expect(result).toHaveProperty('extractedFields');
    expect(result).toHaveProperty('suggestedFilename');
    expect(result).toHaveProperty('confidenceScore');
    expect(result.confidenceScore).toBeGreaterThanOrEqual(0.40);
    expect(result.confidenceScore).toBeLessThanOrEqual(1.0);
  });

  it('gera nome de arquivo sugerido no formato padrão <TIPO>_<NOME>_<DATA>', async () => {
    const result = await provider.analyzeDocument(
      Buffer.from('fake-pdf-bytes'),
      'application/pdf',
      'rg.pdf'
    );

    const today = new Date().toISOString().slice(0, 10);
    expect(result.suggestedFilename).toContain(today);
    expect(result.suggestedFilename).toMatch(/^[A-Z_0-9-]+$/);
  });

  it('possui propriedades de auditoria de versão de modelo e prompt', () => {
    expect(provider.providerName).toBe('stub');
    expect(provider.modelVersion).toBeDefined();
    expect(provider.promptVersion).toBeDefined();
  });
});
