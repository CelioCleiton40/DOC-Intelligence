# 06 — Modelo de Dados e Estratégia de Persistência

## 1. Modelo Entidade-Relacionamento

O banco de dados relacional PostgreSQL gerencia o ciclo de vida, integridade e concorrência do sistema através do Prisma ORM:

```
┌─────────────────────────┐       ┌───────────────────────────┐
│       documents         │ 1   1 │    processing_results     │
├─────────────────────────┼───────┼───────────────────────────┤
│ id (PK)                 │◄──────│ id (PK)                   │
│ user_id (FK)            │       │ document_id (FK, UNIQUE)  │
│ filename                │       │ document_type             │
│ file_path               │       │ confidence_score          │
│ file_size               │       │ suggested_filename        │
│ mime_type               │       │ extracted_fields (JSONB)  │
│ sha256_hash             │       │ provider                  │
│ status (ENUM)           │       │ model_version             │
│ failure_reason (ENUM)   │       │ prompt_version            │
│ created_at              │       │ created_at                │
│ updated_at              │       └───────────────────────────┘
└───────────┬─────────────┘
            │ 1
            │
            │ N
┌───────────▼─────────────┐
│       audit_logs        │
├─────────────────────────┤
│ id (PK)                 │
│ document_id (FK)        │
│ actor_id                │
│ action                  │
│ previous_status         │
│ new_status              │
│ details (JSONB)         │
│ created_at              │
└─────────────────────────┘
```

---

## 2. Decisões de Modelagem

### 2.1. Enum `DocumentStatus`
- `PENDING`: Documento recebido e enfileirado no BullMQ.
- `PROCESSING`: Job sendo executado pelo worker de IA.
- `APPROVED`: Aprovado automaticamente (score >= threshold) ou aprovado por revisor humano.
- `NEEDS_REVIEW`: Encaminhado para a esteira de revisão humana.
- `REJECTED`: Rejeitado por revisor humano ou corrompido irremediavelmente.

### 2.2. Enum `FailureReason`
Diferencia os cenários de falha para a equipe de revisão e observabilidade:
- `LOW_CONFIDENCE`: A IA processou o arquivo, mas a certeza ficou abaixo do threshold mínimo estipulado.
- `AI_UNAVAILABLE`: O provedor de IA falhou mesmo após os retries automáticos.

### 2.3. Índices Estratégicos
- `idx_documents_sha256`: Permite deduplicação em tempo $O(1)$ no momento do upload.
- `idx_documents_status`: Otimiza a busca na fila de revisão (`NEEDS_REVIEW`) e consultas de monitoramento.
- `idx_documents_user_id`: Garante performance e isolamento nas verificações Anti-BOLA.

### 2.4. Concorrência via `SELECT FOR UPDATE SKIP LOCKED`
Para permitir que dezenas de revisores operem em paralelo sem contenção:
```sql
SELECT * FROM documents
WHERE status = 'NEEDS_REVIEW'
ORDER BY created_at ASC
LIMIT 10
FOR UPDATE SKIP LOCKED;
```
As linhas selecionadas para um revisor ficam travadas na transação aberta e são invisíveis para os outros revisores, sem travamento de tabela ou esperas bloqueantes.
