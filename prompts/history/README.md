# Histórico de Prompts do Agente

Este diretório contém os prompts enviados ao agente, na íntegra e em ordem cronológica.
Exigência do enunciado: "os prompts, na íntegra e em ordem, num diretório do repositório — como foram escritos, não reescritos depois para ficarem bonitos".

---

## 001 — Prompt inicial (2026-08-30)

Conteúdo: enunciado completo do desafio + descrição da arquitetura + solicitação de plano de implementação.

O prompt incluiu:
- Especificação completa do produto (5 comportamentos-alvo)
- Fatos do ambiente (a–g)
- Escolha de trilha (A ou B)
- Tamanho da entrega esperado
- Arquivos já existentes no repositório: `docs/archit/architecture.md` e `docs/adrs/ADR-001-database.md`

Ver texto completo no histórico de conversa da ferramenta.

---

## 002 — Aprovação do plano v2 (2026-08-30)

O desenvolvedor revisou o plano v1 gerado pelo agente, identificou as inconsistências (ver AGENTS.md), e enviou o plano v2 corrigido como prompt de aprovação. O plano v2 incluía:

- Correção terminológica: locking pessimista (não otimista) no ADR-005
- ADR-007 novo: threshold configurável e versionado
- ADR-008 novo: sigilo profissional OAB + LGPD
- Campo `failure_reason` adicionado ao schema
- Endpoint `GET /monitoring/queue-health`
- Confirmação das decisões fechadas: Trilha A, storage local, auth placeholder

Após o envio do plano v2 corrigido, o agente iniciou a execução.
