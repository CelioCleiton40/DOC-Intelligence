# 002 — Prompt de Revisão do Plano v1 e Aprovação do Plano v2

**Data**: 2026-08-30  
**Autor**: Desenvolvedor Líder  
**Destinatário**: Agente Antigravity (Claude Sonnet 4.6 Thinking)

---

## Texto Integral do Prompt Enviado:

```text
Revisei minuciosamente o plano v1 que você produziu. Identifiquei 4 inconsistências/lacunas importantes que precisam ser corrigidas antes de qualquer implementação:

1. Contradição no Locking (ADR-005):
Você citou "locking pessimista" no texto e "locking otimista" na tabela de ADRs. Isso é inconsistente. Vamos padronizar como locking pessimista usando `SELECT FOR UPDATE SKIP LOCKED` no PostgreSQL, que é o padrão da indústria para filas concorrentes de revisão.

2. Threshold não pode ser constante fixa (ADR-007):
Você colocou 80% fixo no código. Crie o ADR-007 para tornar o threshold configurável por tipo de documento e versionado em JSON/tabela, já que modelos de IA sofrem drift e tipos documentais possuem requisitos de precisão diferentes.

3. Sigilo da Advocacia e LGPD (ADR-008):
Você considerou apenas LGPD geral. O contexto é escritório de advocacia. Precisamos do ADR-008 para tratar o sigilo profissional da OAB, isolamento de PII nos logs Pino e diretrizes de Zero Data Retention para provedores de IA.

4. Distinção de Erro no Modelo de Dados:
Adicione o enum `failure_reason` (com valores `LOW_CONFIDENCE` e `AI_UNAVAILABLE`) ao schema para diferenciar na esteira de revisão quando a IA deu resposta incerta versus quando a API de IA caiu.

Gere o plano v2 corrigido incorporando estas 4 correções. Após o plano v2 aprovado, começaremos a implementação arquivo por arquivo.
```
