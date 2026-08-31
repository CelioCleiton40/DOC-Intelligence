import type { AIProvider } from './ai.provider.interface';
import { StubAIProvider } from './ai.stub.provider';
import { OpenAICompatibleAIProvider } from './ai.openai-compatible.provider';
import logger from '../../shared/utils/logger';

/**
 * Factory de providers de IA.
 *
 * Seleciona o provider com base em AI_PROVIDER (variável de ambiente).
 * Adicionar um novo provider = 1 nova classe + 1 novo case aqui.
 * Nenhum outro módulo é tocado — ver ADR-003.
 *
 * Providers disponíveis:
 *   stub              — dublê determinístico para testes e offline (padrão)
 *   nvidia            — NVIDIA NIM API (OpenAI Compatible) com Llama 3.1 70B
 *   openai            — OpenAI API padrão
 *   openai-compatible — Qualquer endpoint compatível com OpenAI (Groq, Ollama, vLLM)
 */
export function createAIProvider(): AIProvider {
  const providerName = (process.env.AI_PROVIDER || 'stub').toLowerCase();

  logger.info({ msg: 'Inicializando AI provider', provider: providerName });

  switch (providerName) {
    case 'stub':
      return new StubAIProvider();

    case 'nvidia':
    case 'openai':
    case 'openai-compatible':
      return new OpenAICompatibleAIProvider();

    default:
      logger.warn({
        msg: `Provider desconhecido: "${providerName}". Usando stub como fallback.`,
      });
      return new StubAIProvider();
  }
}

// Instância singleton — criada uma vez no boot do worker
export const aiProvider: AIProvider = createAIProvider();

