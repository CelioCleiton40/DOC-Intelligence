# 003 — Prompt de Execução: Implementação da Fatia Vertical e Testes

**Data**: 2026-08-30  
**Autor**: Desenvolvedor Líder  
**Destinatário**: Agente Antigravity (Claude Sonnet 4.6 Thinking)

---

## Texto Integral do Prompt Enviado:

```text
Plano v2 aprovado. Vamos iniciar a implementação da fatia vertical completa:

1. Configuração do Prisma Schema com Document, ProcessingResult e AuditLog, incluindo os enums DocumentStatus e FailureReason.
2. Criação do Provider Pattern para IA com AIProvider interface e StubAIProvider determinístico para testes.
3. Criação do ThresholdService com suporte a limiares configuráveis por tipo.
4. Implementação do pipeline de upload com validação de magic bytes, cálculo de SHA-256 e deduplicação de processamento.
5. Configuração da fila BullMQ com worker de processamento resiliente (retry + backoff).
6. Implementação do ReviewRepository com `SELECT FOR UPDATE SKIP LOCKED` e ReviewService com ações de aprovação, rejeição e correção.
7. Endpoints Fastify com schemas Zod, Swagger OpenAPI e tratamento global de erros AppError.

Implemente com testes unitários e de integração para cada camada usando Vitest.
```
