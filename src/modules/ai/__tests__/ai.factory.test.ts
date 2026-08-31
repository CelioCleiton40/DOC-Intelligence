import { describe, it, expect } from 'vitest';
import { createAIProvider } from '../ai.factory';
import { StubAIProvider } from '../ai.stub.provider';
import { OpenAICompatibleAIProvider } from '../ai.openai-compatible.provider';

describe('createAIProvider', () => {
  it('retorna instância de StubAIProvider quando AI_PROVIDER=stub', () => {
    process.env.AI_PROVIDER = 'stub';
    const provider = createAIProvider();
    expect(provider).toBeInstanceOf(StubAIProvider);
    expect(provider.providerName).toBe('stub');
  });

  it('retorna instância de OpenAICompatibleAIProvider quando AI_PROVIDER=nvidia', () => {
    process.env.AI_PROVIDER = 'nvidia';
    process.env.NVIDIA_BASE_URL = 'https://integrate.api.nvidia.com/v1';
    const provider = createAIProvider();
    expect(provider).toBeInstanceOf(OpenAICompatibleAIProvider);
    expect(provider.providerName).toBe('nvidia');
  });

  it('retorna instância de OpenAICompatibleAIProvider quando AI_PROVIDER=openai', () => {
    process.env.AI_PROVIDER = 'openai';
    process.env.AI_BASE_URL = 'https://api.openai.com/v1';
    const provider = createAIProvider();
    expect(provider).toBeInstanceOf(OpenAICompatibleAIProvider);
    expect(provider.providerName).toBe('openai-compatible');
  });

  it('retorna fallback StubAIProvider quando AI_PROVIDER é desconhecido', () => {
    process.env.AI_PROVIDER = 'desconhecido';
    const provider = createAIProvider();
    expect(provider).toBeInstanceOf(StubAIProvider);
  });
});

