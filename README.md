# DOC Intelligence

Sistema de inteligência documental para classificação, extração, deduplicação e revisão humana de documentos recebidos por aplicações internas.

---

## Pré-requisitos

- Node.js >= 20
- Docker e Docker Compose (para PostgreSQL e Redis)

---

## Instalação e execução

### 1. Clone e instale dependências

```bash
git clone <repo-url>
cd doc-intelligence
npm install
```

### 2. Configure o ambiente

```bash
cp .env.example .env
# Edite .env se necessário (as variáveis padrão funcionam com o docker-compose)
```

### 3. Suba o PostgreSQL e Redis

```bash
docker-compose up -d
```

Aguarde os containers ficarem saudáveis:

```bash
docker-compose ps
```

### 4. Aplique as migrations do banco

```bash
npx prisma migrate dev --name init
```

### 5. Inicie o servidor

```bash
npm run dev
```

O servidor sobe em `http://localhost:3000`.

---

## Verificação rápida

### Health check

```bash
curl http://localhost:3000/health
```

Esperado:
```json
{ "status": "ok", "timestamp": "...", "service": "doc-intelligence" }
```

### Upload de documento

```bash
curl -X POST http://localhost:3000/documents/upload \
  -F "files=@/caminho/para/documento.jpg"
```

Esperado:
```json
{
  "batchId": "batch_abc123",
  "documents": [
    { "documentId": "uuid", "status": "PENDING_PROCESSING", "duplicate": false }
  ]
}
```

### Upload do mesmo arquivo (duplicata)

```bash
curl -X POST http://localhost:3000/documents/upload \
  -F "files=@/caminho/para/documento.jpg"
```

Esperado:
```json
{
  "batchId": "batch_xyz",
  "documents": [
    { "documentId": "uuid", "status": "DUPLICATE", "duplicate": true, "originalDocumentId": "uuid" }
  ]
}
```

### Consulta do resultado

```bash
curl http://localhost:3000/documents/<documentId>
```

Após 1–4 segundos (latência simulada do stub), o status muda para `APPROVED` ou `UNDER_REVIEW`.

### Listagem com filtro

```bash
curl "http://localhost:3000/documents?status=UNDER_REVIEW&page=1&limit=20"
```

### Fila de revisão humana

```bash
curl "http://localhost:3000/review/queue?reviewerId=revisor_1&limit=5"
```

### Submeter revisão

```bash
curl -X PATCH http://localhost:3000/review/<documentId> \
  -H "Content-Type: application/json" \
  -d '{
    "reviewerId": "revisor_1",
    "action": "APPROVED",
    "correctedFields": { "nome": "Nome Corrigido" },
    "notes": "Campo nome estava com erro de OCR"
  }'
```

### Saúde da fila

```bash
curl http://localhost:3000/monitoring/queue-health
```

---

## Endpoints

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/health` | Health check |
| POST | `/documents/upload` | Upload de documentos (multipart) |
| GET | `/documents` | Listagem com filtro de status e paginação |
| GET | `/documents/:id` | Consulta de documento por ID |
| GET | `/review/queue` | Fila de revisão humana (com SKIP LOCKED) |
| PATCH | `/review/:documentId` | Submeter revisão (aprovar/rejeitar/reprocessar) |
| GET | `/monitoring/queue-health` | Saúde da fila de processamento |

---

## Estrutura do projeto

```
src/
  modules/
    documents/      ← upload, deduplicação, consulta
    processing/     ← worker BullMQ, job handler
    review/         ← revisão humana com locking pessimista
    ai/             ← interface + stub + factory de providers
    monitoring/     ← saúde da fila

  shared/
    errors/         ← hierarquia de erros tipados
    types/          ← DTOs e tipos compartilhados
    utils/          ← hash, validação de arquivo, logger

  config/
    thresholds.json ← threshold de confiança por tipo (ADR-007)

  infra/
    database/       ← cliente Prisma singleton
    queue/          ← configuração BullMQ + Redis
    storage/        ← adapter de storage (local/S3-ready)

prompts/
  classify-and-extract.md   ← prompt versionado (v1.0)

docs/
  adrs/             ← ADR-001 a ADR-008
  archit/           ← arquitetura de alto nível
```

---

## O que foi testado e por quê

A fatia vertical implementada cobre o caminho completo:

**Upload → Hash → Dedup → Fila → Worker stub → Resultado consultável**

Os pontos que mais exigiram atenção e que foram verificados manualmente:

1. **Deduplicação**: Enviar o mesmo arquivo duas vezes retorna `DUPLICATE` sem processar novamente. Verificado com `curl`.

2. **Fluxo assíncrono**: O upload retorna imediatamente com `PENDING_PROCESSING`. O resultado aparece após a latência simulada (1–4s no stub). Verificado consultando `GET /documents/:id` em polling manual.

3. **Dois caminhos do score**: O stub gera ~70% dos casos como `APPROVED` e ~30% como `UNDER_REVIEW`. Verificado enviando múltiplos arquivos e consultando os resultados.

4. **Revisão humana**: Documentos `UNDER_REVIEW` aparecem em `GET /review/queue`. A ação `APPROVED` com `correctedFields` atualiza os campos extraídos e registra a ação em `review_actions`.

**Não foi escrito um suite de testes automatizados.** A escolha foi priorizar a implementação completa da fatia vertical com documentação de arquitetura robusta (ADRs, análise dos fatos do ambiente) — decisão registrada na carta de fechamento. O ponto mais crítico para um teste unitário seria o `processDocumentJob` em `processing.job.ts`, especialmente o comportamento de `handleJobFailedAllAttempts` após esgotar tentativas.

---

## Parando o ambiente

```bash
# Parar o servidor: Ctrl+C
docker-compose down
```

---

## Variáveis de ambiente relevantes

| Variável | Padrão | Descrição |
|----------|--------|-----------|
| `AI_PROVIDER` | `stub` | Provider de IA (`stub`, `openai`, `gemini`, `claude`) |
| `PROCESSING_MAX_ATTEMPTS` | `3` | Tentativas máximas por documento |
| `WORKER_CONCURRENCY` | `5` | Documentos em processamento simultâneo |
| `AI_PROVIDER_TIMEOUT_MS` | `45000` | Timeout de chamada ao provider |
| `MAX_FILE_SIZE_BYTES` | `20971520` | Tamanho máximo de arquivo (20 MB) |

Veja `.env.example` para a lista completa.
