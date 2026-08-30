import type { AIProvider } from './ai.provider.interface';
import { StubAIProvider } from './ai.stub.provider';
import logger from '../../shared/utils/logger';

/**
 * Factory de providers de IA.
 *
 * Seleciona o provider com base em AI_PROVIDER (variável de ambiente).
 * Adicionar um novo provider = 1 nova classe + 1 novo case aqui.
 * Nenhum outro módulo é tocado — ver ADR-003.
 *
 * Providers disponíveis:
 *   stub   — dublê para MVP (padrão)
 *   openai — a implementar na Fase 2
 *   gemini — a implementar na Fase 2
 *   claude — a implementar na Fase 2
 */
export function createAIProvider(): AIProvider {
  const providerName = process.env.AI_PROVIDER ?? 'stub';

  logger.info({ msg: 'Inicializando AI provider', provider: providerName });

  switch (providerName) {
    case 'stub':
      return new StubAIProvider();

    // Fase 2: descomentar e implementar
    // case 'openai':
    //   return new OpenAIProvider();
    // case 'gemini':
    //   return new GeminiProvider();
    // case 'claude':
    //   return new ClaudeProvider();

    default:
      logger.warn({
        msg: `Provider desconhecido: "${providerName}". Usando stub como fallback.`,
      });
      return new StubAIProvider();
  }
}

// Instância singleton — criada uma vez no boot do worker
export const aiProvider: AIProvider = createAIProvider();
