# ADR-007 — Threshold de Confiança: Configurável e Versionado

## Status

Aceito

## Contexto

O enunciado define 80% como threshold para aprovação automática. O fato f indica que prompts e modelos mudarão ao longo do primeiro ano — e quando o modelo muda, a distribuição de scores muda junto. Um threshold fixo hardcoded no código seria silenciosamente incorreto após cada atualização de modelo.

Além disso, diferentes tipos de documento têm características visuais distintas. Um comprovante de residência (geralmente uma conta de luz fotografada) tende a produzir scores mais baixos do que um RG com foto nítida. Um threshold único para todos os tipos resulta em excesso de revisão humana para alguns tipos e aprovação indevida para outros.

## Opções Consideradas

### Threshold hardcoded (0.80 para todos)

```typescript
if (score >= 0.80) approve();
```

Vantagem: simples.

Desvantagem:

- Invisível: não aparece em nenhum registro de decisão
- Não rastreável: se o threshold mudou, não há histórico
- Inflexível: todos os tipos de documento tratados igual

Descartado.

### Threshold em variável de ambiente

```env
CONFIDENCE_THRESHOLD=0.80
```

Vantagem: configurável sem recompilar.

Desvantagem:

- Valor único para todos os tipos
- Não versionado: não há histórico de mudanças (variáveis de ambiente não têm git history)
- Não auditável: o valor em vigor quando um documento foi processado não fica registrado

Descartado.

### Threshold em arquivo JSON versionado no git

`src/config/thresholds.json` define valor padrão e overrides por tipo de documento.

O valor em uso no momento do processamento é gravado em `processing_results.confidence_threshold_used`.

Vantagem:

- Versionado: git log mostra quando e por que o threshold mudou
- Auditável: cada resultado registra qual threshold foi aplicado
- Diferenciado: por tipo de documento
- Revisável: mudança de threshold é um PR com diff visível

## Decisão

Threshold em `src/config/thresholds.json`, lido no boot do worker. O valor efetivo é gravado em `confidence_threshold_used` em cada `ProcessingResult`.

## Consequências

- Mudar o threshold de um tipo de documento = editar o JSON + commit
- O diff do commit documenta a motivação (mensagem de commit)
- Documentos processados antes e depois da mudança têm thresholds diferentes registrados — auditável sem ambiguidade
- Reprocessar um documento após mudança de threshold recalcula com o novo valor
