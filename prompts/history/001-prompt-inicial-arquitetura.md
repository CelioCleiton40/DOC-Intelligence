# 001 — Prompt Inicial: Análise de Requisitos e Planejamento Arquitetural

**Data**: 2026-08-30  
**Autor**: Desenvolvedor Líder  
**Destinatário**: Agente Antigravity (Claude Sonnet 4.6 Thinking)

---

## Texto Integral do Prompt Enviado:

```text
Você é meu parceiro sênior de engenharia de software para o desafio técnico DOC Intelligence.

Contexto do Projeto:
Estamos construindo uma solução de inteligência documental para triagem e processamento em escritórios de advocacia.
O sistema precisa receber documentos brutos (RG, CNH, Comprovante de Residência, Procuração, Contrato de Honorários e Outros), processá-los com IA, avaliar a confiança e gerenciar uma esteira de revisão humana quando a IA não tiver certeza suficiente.

Fatos Críticos do Ambiente:
(a) A IA demora entre 5 e 40 segundos para responder.
(b) Os arquivos vêm de celulares/WhatsApp sem validação prévia.
(c) Há reenvio frequente do mesmo documento (duplicação).
(d) Há dados pessoais altamente sensíveis e sigilo profissional da OAB.
(e) O sistema pode receber picos de 800 documentos simultâneos.
(f) O modelo e os prompts da IA mudarão com frequência.
(g) Dois ou mais revisores humanos trabalharão na esteira ao mesmo tempo.

Decisões Iniciais:
- Escolhemos a TRILHA A — Back-end.
- Foco em uma fatia vertical completa, enxuta e robusta: Upload -> Validação -> Fila -> IA -> Threshold -> Persistência -> Revisão -> Consulta.
- Usaremos Node.js, Fastify, TypeScript, PostgreSQL (Prisma), Redis (BullMQ).

Sua Tarefa:
Elabore o plano arquitetural v1 completo, detalhando os módulos, o ciclo de vida do documento, os ADRs necessários e a estrutura de pastas do projeto. Não gere código ainda, foque no plano e nas decisões.
```
