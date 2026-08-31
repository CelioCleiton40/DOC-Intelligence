# 04 — Arquitetura do Sistema

## 1. Visão Geral em Camadas

O DOC Intelligence adota uma arquitetura modular orientada a domínio (Domain-Driven / Clean Architecture pragmática) dividida em 4 camadas bem delimitadas:

```
┌─────────────────────────────────────────────────────────────┐
│                    CAMADA DE ENTRADA (HTTP / API)           │
│  Fastify • Schemas Zod • Middlewares (JWT/RBAC/Rate-Limit) │
└───────────────────────────────┬─────────────────────────────┘
                                │
┌───────────────────────────────▼─────────────────────────────┐
│                    CAMADA DE APLICAÇÃO & SERVIÇOS           │
│  UploadService • QueryService • ReviewService • Threshold   │
└───────────────┬───────────────────────────────┬─────────────┘
                │                               │
┌───────────────▼──────────────┐ ┌──────────────▼─────────────┐
│    INFRAESTRUTURA & FILAS    │ │    INTEGRAÇÃO DE IA        │
│  BullMQ (Redis) Workers      │ │  AIProvider Interface      │
│  PostgreSQL (Prisma ORM)     │ │  ├─ StubAIProvider (Testes)│
│  Storage Adapter (Local/S3)  │ │  └─ OpenAICompatibleAI (Real)│
└──────────────────────────────┘ └────────────────────────────┘
```

---

## 2. Padrões Arquiteturais Adotados

### 2.1. Provider Pattern para IA (ADR-003)
Isola completamente a lógica de inferência de inteligência artificial atrás do contrato `AIProvider`. A aplicação não sabe se a resposta vem de um modelo local, dublê de testes, OpenAI ou NVIDIA NIM.

### 2.2. Background Worker com Fila Assíncrona (ADR-002)
Desacopla a ingestão HTTP do processamento de IA (que leva de 5 a 40 segundos). Garante que a API responda em milissegundos e previne esgotamento de memória em picos de 800+ uploads.

### 2.3. Repository Pattern com Transações Seguras (ADR-001 & ADR-005)
Centraliza o acesso ao PostgreSQL via Prisma, aplicando `SELECT FOR UPDATE SKIP LOCKED` para eliminar concorrência predatória na fila de revisão entre múltiplos advogados/analistas.

### 2.4. Storage Adapter (ADR-006)
Encapsula o salvamento físico de arquivos atrás de `StorageAdapter`, permitindo rodar em disco local durante desenvolvimento e migrar para S3/Azure Blob em produção com zero impacto de refatoração.

---

## 3. Segurança Arquitetural

1. **Defesa em Profundidade no Upload**: MIME type declarado + validação de assinatura binária (*magic bytes*) + sanitização de nomes de arquivo + anti-malware scanner plugável.
2. **Isolamento de PII em Logs**: Sanitizador automático intercepta logs Pino e remove CPF, RG e nomes antes da persistência de logs.
3. **Controle de Acesso em Nível de Objeto (Anti-BOLA)**: Consultas a documentos filtram obrigatoriamente pelo `userId` do token, impedindo que um atendente visualize documentos de outro sem permissão expressa.
