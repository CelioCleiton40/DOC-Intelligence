# AGENTS.md — Instruções do Agente para DOC Intelligence

Este arquivo documenta o uso de IA como ferramenta de engenharia no desenvolvimento deste projeto, conforme exigido pelo enunciado do desafio.

---

## Agente utilizado

**Antigravity (Google DeepMind)** — modelo Claude Sonnet 4.6 (Thinking), via IDE Antigravity.

---

## Como o agente foi usado

O agente foi usado como parceiro de engenharia, não como gerador automático de código. O fluxo foi:

1. O desenvolvedor escreveu o enunciado completo e o plano v1 como prompt.
2. O agente produziu o plano v1 completo com lacunas e inconsistências (ver seção "Onde o agente errou").
3. O desenvolvedor corrigiu as inconsistências e aprovou o plano v2.
4. O agente executou a implementação arquivo por arquivo, com revisão do desenvolvedor.

---

## Prompts enviados (em ordem cronológica)

Os prompts completos estão no diretório `prompts/history/`. Os arquivos estão numerados em ordem de envio e contêm o texto exato como foi digitado, sem edição posterior.

---

## Onde o agente errou e o que foi feito

### Erro 1: Contradição terminológica no ADR-005

O agente produziu o plano v1 com "pessimistic locking" na tabela de fatos do ambiente e "locking otimista" na tabela de ADRs — dois termos opostos para o mesmo mecanismo, no mesmo documento.

**Como foi percebido**: O desenvolvedor leu o plano antes de aprovar e identificou a contradição entre as duas tabelas.

**O que foi feito**: O desenvolvedor corrigiu e padronizou para "locking pessimista" (correto, pois `SELECT FOR UPDATE SKIP LOCKED` trava a linha na hora) em todo o plano v2.

### Erro 2: Threshold como constante implícita

O plano v1 definia o threshold de 80% como uma regra fixa em código, sem considerar que ele mudará quando o modelo mudar (fato f) e que tipos diferentes de documento têm características distintas.

**Como foi percebido**: O desenvolvedor percebeu que o threshold mereceria o mesmo tratamento de versionamento dado aos prompts.

**O que foi feito**: O desenvolvedor propôs o ADR-007 (threshold configurável por tipo em JSON versionado). O agente implementou conforme especificado.

### Erro 3: ADR-008 ausente

O plano v1 tratou o fato d (dados pessoais sensíveis) apenas sob a ótica da LGPD. O ambiente é um escritório de advocacia — o sigilo profissional da OAB é uma camada adicional de proteção que a LGPD genérica não cobre e que tem implicações jurídicas distintas (incluindo a exigência de análise jurídica antes de ativar um provider real de IA).

**Como foi percebido**: O desenvolvedor conhece o contexto jurídico do cliente.

**O que foi feito**: O desenvolvedor especificou o ADR-008. O agente produziu o conteúdo técnico e jurídico conforme orientado.

### Erro 4: `failure_reason` ausente no modelo de dados

O plano v1 não diferenciava "IA respondeu com baixa confiança" de "IA não respondeu". Para o revisor humano, essa distinção é importante: o primeiro caso tem um resultado parcial para analisar; o segundo, não.

**Como foi percebido**: O desenvolvedor revisou a tabela de status e percebeu que o campo estava faltando.

**O que foi feito**: O desenvolvedor adicionou `failure_reason` (enum `LOW_CONFIDENCE | AI_UNAVAILABLE`) à especificação. O agente implementou.

---

## Skills e configuração

Nenhuma skill ou MCP server específico foi configurado além do agente padrão. O controle de qualidade foi feito via revisão humana do plano antes da execução.
