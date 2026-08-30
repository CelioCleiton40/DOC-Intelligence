/**
 * @fileoverview Testes unitários para a Factory de Provedores de IA.
 */

import { describe, it, expect } from 'vitest';
import { createAIProvider } from '../ai.factory';
import { StubAIProvider } from '../ai.stub.provider';

describe('createAIProvider', () => {
  it('retorna instância de StubAIProvider quando AI_PROVIDER=stub', () => {
    process.env.AI_PROVIDER = 'stub';
    const provider = createAIProvider();
    expect(provider).toBeInstanceOf(StubAIProvider);
    expect(provider.providerName).toBe('stub');
  });

  it('retorna fallback StubAIProvider quando AI_PROVIDER é desconhecido', () => {
    process.env.AI_PROVIDER = 'desconhecido';
    const provider = createAIProvider();
    expect(provider).toBeInstanceOf(StubAIProvider);
  });
});
