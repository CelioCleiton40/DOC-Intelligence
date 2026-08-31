# 08 — Uso de IA como Ferramenta de Engenharia

Este documento cumpre a exigência formal do desafio sobre **transparência e rastreabilidade no uso de ferramentas de Inteligência Artificial**, detalhando o papel do desenvolvedor como líder técnico e condutor do projeto.

---

## 1. Ferramentas e Configurações Utilizadas

- **Agente de Engenharia**: Antigravity IDE (Google DeepMind), operando com o modelo Claude Sonnet 4.6 (com raciocínio / *Thinking Mode* ativo).
- **Framework de Desenvolvimento**: Node.js v20+, TypeScript, Fastify, Prisma ORM, BullMQ, Redis, Vitest.
- **Provider de IA em Testes**: `StubAIProvider` (determinístico para suíte de testes) e `OpenAICompatibleAIProvider` (NVIDIA NIM / OpenAI).

---

## 2. Metodologia de Interação Desenvolvedor-Agente

O agente de IA **não gerou código autonomamente a esmo**. O fluxo de trabalho seguiu uma esteira rigorosa de engenharia:

```
[1. Especificação & Restrições (Humano)]
                   ↓
[2. Proposta de Plano Arquitetural v1 (Agente)]
                   ↓
[3. Crítica, Detecção de Inconsistências & Correção (Humano)]
                   ↓
[4. Aprovação do Plano v2 & Refinamento dos ADRs (Humano)]
                   ↓
[5. Implementação Iterativa & Suíte de Testes Arquivo por Arquivo (Parceria)]
                   ↓
[6. Validação de Segurança, BOLA e Concorrência (Humano + Testes)]
```

---

## 3. Análise Crítica: Onde o Agente Errou, Como Foi Detectado e O Que Foi Feito

A liderança técnica do desenvolvedor foi indispensável para evitar armadilhas conceituais e jurídicas geradas pelo modelo generativo:

### ⚠️ Erro 1: Contradição terminológica no mecanismo de Locking (ADR-005)
- **O que o agente gerou**: No plano inicial v1, o agente utilizou o termo *"locking pessimista"* na descrição dos fatos do ambiente, mas escreveu *"locking otimista com version column"* na tabela de decisões de ADRs. Dois conceitos opostos para o mesmo problema.
- **Como o desenvolvedor detectou**: Durante a leitura minuciosa da matriz de decisões antes da aprovação do código.
- **O que foi feito**: O desenvolvedor corrigiu a contradição e exigiu a padronização para **locking pessimista** via `SELECT FOR UPDATE SKIP LOCKED`, que é a abordagem tecnicamente correta para filas transacionais de alta concorrência sem contenção de threads.

### ⚠️ Erro 2: Threshold de confiança como constante implícita em código
- **O que o agente gerou**: O agente pretendia chumbar o threshold de 80% (`0.80`) como uma constante `const THRESHOLD = 0.8` no código TypeScript, ignorando o fato de que a confiança varia dependendo do tipo documental e que modelos de IA sofrem *drift* e evolução.
- **Como o desenvolvedor detectou**: O desenvolvedor percebeu que um RG com foto requer um threshold mais rigoroso (ex: 85%) que uma procuração de texto corrido (ex: 75%), e que isso precisa ser ajustável sem recompilar a aplicação.
- **O que foi feito**: O desenvolvedor orientou a criação do **ADR-007** e do `ThresholdService`, implementando carregamento dinâmico e versionado de thresholds por tipo de documento.

### ⚠️ Erro 3: Ausência de tratamento específico para o Sigilo Profissional da OAB (ADR-008)
- **O que o agente gerou**: O agente considerou apenas a LGPD genérica para proteção de dados, tratando arquivos como dados comuns.
- **Como o desenvolvedor detectou**: O desenvolvedor conhece o contexto operacional de escritórios de advocacia, onde o sigilo profissional (Estatuto da OAB, Lei 8.906/94) impõe dever de inviolabilidade superior a simples termos de uso civis.
- **O que foi feito**: O desenvolvedor exigiu a criação do **ADR-008**, formalizando regras de isolamento físico de binários, anonimização ativa de logs Pino para PII e condicionamento de ativação de provedores de IA em nuvem a contratos com cláusula de *Zero Data Retention* (ZDR).

### ⚠️ Erro 4: Ausência de enum `failure_reason` na modelagem
- **O que o agente gerou**: O agente propôs apenas status binário para falhas (`REJECTED` ou `ERROR`), misturando quando a IA respondeu com baixa confiança e quando a API da IA caiu por timeout/indisponibilidade.
- **Como o desenvolvedor detectou**: Ao analisar a esteira de triagem do revisor, o desenvolvedor notou que o revisor precisa saber se vai analisar um documento com campos pré-extraídos (baixa confiança) ou se terá que preencher tudo do zero (IA indisponível).
- **O que foi feito**: O desenvolvedor adicionou o enum `FailureReason` (`LOW_CONFIDENCE | AI_UNAVAILABLE`) ao schema do Prisma e às DTOs da API.

---

## 4. Rastreabilidade de Prompts

Todos os prompts enviados durante a concepção e implementação do projeto estão preservados na íntegra no diretório:

📁 `prompts/history/`
- [001-prompt-inicial-arquitetura.md](file:///c:/Users/cleit/OneDrive/%C3%81rea%20de%20Trabalho/testelamark/DOC-Intelligence/prompts/history/001-prompt-inicial-arquitetura.md)
- [002-revisao-e-plano-v2.md](file:///c:/Users/cleit/OneDrive/%C3%81rea%20de%20Trabalho/testelamark/DOC-Intelligence/prompts/history/002-revisao-e-plano-v2.md)
- [003-implementacao-fatia-vertical.md](file:///c:/Users/cleit/OneDrive/%C3%81rea%20de%20Trabalho/testelamark/DOC-Intelligence/prompts/history/003-implementacao-fatia-vertical.md)
- [004-seguranca-robustez-e-testes.md](file:///c:/Users/cleit/OneDrive/%C3%81rea%20de%20Trabalho/testelamark/DOC-Intelligence/prompts/history/004-seguranca-robustez-e-testes.md)
