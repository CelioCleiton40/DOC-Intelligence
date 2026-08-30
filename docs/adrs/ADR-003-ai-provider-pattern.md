# ADR-003 — Provider Pattern para IA

## Status

Aceito

## Contexto

O enunciado declara explicitamente que "o modelo do fornecedor será trocado de versão em algum momento, e os prompts vão mudar mais de uma vez ao longo do primeiro ano" (fato f).

O sistema precisa suportar múltiplos provedores (OpenAI, Gemini, Claude) e a troca entre eles sem impacto no restante do código.

## Opções Consideradas

### Chamada direta ao SDK do provider

Vantagem: simples.

Desvantagem: acoplamento direto — trocar o provider exige alterar o worker e possivelmente o job handler. Com três providers possíveis, o código vira uma cadeia de if/else distribuída.

Descartado.

### Strategy Pattern via interface `AIProvider`

Cada provider implementa a mesma interface:

```typescript
interface AIProvider {
  providerName: string;
  modelVersion: string;
  promptVersion: string;
  analyzeDocument(fileBuffer: Buffer, mimeType: string): Promise<AIAnalysisResult>;
}
```

A seleção é feita por factory (`ai.factory.ts`) com base em variável de ambiente `AI_PROVIDER`.

Vantagem:

- Troca de provider = 1 arquivo novo + 1 linha na factory
- Nenhum outro módulo é alterado
- Cada provider pode ter sua própria lógica de timeout e tratamento de erros
- Prompts e versão do modelo ficam encapsulados no provider

Desvantagem:

- Adiciona uma camada de abstração

## Decisão

Utilizar o Strategy Pattern com interface `AIProvider` e factory por variável de ambiente.

## Consequências

### Rastreabilidade (crítica para auditoria)

Cada resultado gravado em `processing_results` inclui:

- `ai_provider`: identificador do provider usado
- `ai_model_version`: versão exata do modelo
- `prompt_version`: versão do prompt (ver ADR-007)

Isso permite auditar qual combinação de provider + modelo + prompt gerou cada resultado, inclusive retroativamente após uma atualização.

### Extensão

Para adicionar o provider OpenAI:

1. Criar `src/modules/ai/openai.provider.ts` implementando `AIProvider`
2. Adicionar `case 'openai':` em `ai.factory.ts`
3. Configurar `AI_PROVIDER=openai` no ambiente

Nenhum outro arquivo é alterado.

### MVP

O provider `stub` implementa a interface com dados fictícios e latência simulada. O comportamento do sistema real pode ser validado sem custo de API.
