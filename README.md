# DOC Intelligence

> **Sistema de inteligência documental para classificação, extração, deduplicação e revisão humana de documentos recebidos por aplicações internas.**

**Autor:** Célio Cleiton  
**Perfil:** Estudante de Engenharia de Software  
**Trilha:** Trilha A — Back-end  

---

## Sumário

- [Visão Geral](#visão-geral)
- [Fatos do Ambiente e Tratamento Arquitetural](#fatos-do-ambiente-e-tratamento-arquitetural)
- [Arquitetura e Princípios de Clean Code](#arquitetura-e-princípios-de-clean-code)
- [Pré-requisitos](#pré-requisitos)
- [Instalação e Execução](#instalação-e-execução)
- [Executando os Testes](#executando-os-testes)
- [Verificação e Exemplos de Uso](#verificação-e-exemplos-de-uso)
- [Endpoints da API](#endpoints-da-api)
- [Estrutura do Projeto](#estrutura-do-projeto)
- [Registro de Decisões de Arquitetura (ADRs)](#registro-de-decisões-de-arquitetura-adrs)

---

## Visão Geral

O **DOC Intelligence** é um serviço back-end projetado para automatizar o processamento de documentos (imagens e PDFs) recebidos por múltiplos canais de atendimento (WhatsApp, e-mail, presencial).

O sistema implementa uma **fatia vertical completa**:
1. **Recepção e Validação**: Validação rigorosa de MIME types, tamanho e sanitização de nomes de arquivo.
2. **Deduplicação Inteligente**: Cálculo de hash SHA-256 no momento do upload com detecção imediata de arquivos idênticos sem custo de IA (ADR-004).
3. **Processamento Assíncrono Desacoplado**: Enfileiramento via BullMQ + Redis com retries exponenciais e controle de concorrência (ADR-002).
4. **Provider Pattern de IA**: Abstração desacoplada de IA com suporte a múltiplos provedores (OpenAI, Gemini, Claude, Stub) e rastreabilidade de versão de modelo/prompt (ADR-003).
5. **Threshold Versionado por Tipo**: Regra de confiança configurada em JSON versionado no Git (ADR-007).
6. **Fila de Revisão Humana**: Distribuição concorrente sem sobreposição de revisores via `SELECT FOR UPDATE SKIP LOCKED` (ADR-005).
7. **Monitoramento e Observabilidade**: Endpoint de saúde da fila e taxa de vazão para janelas de pico (ADR-002).

---

## Fatos do Ambiente e Tratamento Arquitetural

| Fato do Ambiente | Impacto / Risco | Tratamento no DOC Intelligence |
|---|---|---|
| **(a) Latência de IA (5–40s) e falhas transitórias** | Chamada bloqueante derruba a API e gera timeouts. | Processamento 100% assíncrono com BullMQ, retries com backoff exponencial, timeout configurável e distinção de `failure_reason = AI_UNAVAILABLE` após esgotamento de tentativas. |
| **(b) Arquivos sem validação (câmera, WhatsApp)** | Arquivos corrompidos, malformados ou executáveis disfarçados. | Módulo `file-validator` na borda da API: validação de MIME type real, tamanho máximo (20MB) e sanitização de nomes de arquivo. |
| **(c) Reenvio frequente de documentos** | Custo de IA duplicado e inconsistência de dados. | Deduplicação imediata por hash SHA-256 no upload (`status = DUPLICATE`). Limitação documentada no ADR-004 com suporte a `MARKED_DUPLICATE` na revisão humana. |
| **(d) Dados pessoais sensíveis e sigilo profissional** | Violação da LGPD e quebra de sigilo profissional OAB (Lei 8.906/94). | Redação automática de PII nos logs (`pino.redact`), armazenamento isolado sem URL pública, dados extraídos apenas no banco e ADR-008. |
| **(e) Picos de volume (800 docs das 9h às 11h)** | Sobrecarga de memória e esgotamento de conexões. | API stateless que apenas persiste e enfileira (resposta < 50ms). Concorrência de workers configurável e monitoramento via `GET /monitoring/queue-health`. |
| **(f) Mudança frequente de modelos e prompts** | Quebra de contratos e perda de rastreabilidade. | `AIProvider` Strategy Pattern (ADR-003), prompts versionados em arquivos Markdown (`/prompts`) e thresholds de confiança versionados em JSON (ADR-007). |
| **(g) Múltiplos revisores abrindo a fila ao mesmo tempo** | Dois revisores trabalhando no mesmo documento (race condition). | Locking pessimista via `SELECT ... FOR UPDATE SKIP LOCKED` no PostgreSQL (ADR-005), distribuindo itens disjuntos a cada conferente. |

---

## Arquitetura e Princípios de Clean Code

- **Clean Code & Modularidade**: Todos os arquivos de código-fonte possuem **≤ 150 linhas**, respeitando o Princípio da Responsabilidade Única (SRP).
- **Documentação JSDoc Completa**: Todas as funções públicas, interfaces e DTOs possuem anotações de propósito, parâmetros e retorno.
- **Tipagem Estrita**: TypeScript configurado com `strict: true` e path aliases (`@modules/*`, `@shared/*`, `@infra/*`, `@config/*`).
- **Tratamento de Erros Tipados**: Hierarquia baseada em `AppError` com códigos estáveis e status HTTP correspondentes.

```
src/
├── app.ts                  # Factory da API Fastify, middlewares e error handler
├── server.ts               # Inicialização do servidor HTTP e graceful shutdown
├── config/
│   └── thresholds.json     # Configuração versionada de thresholds por tipo (ADR-007)
├── infra/
│   ├── database/           # Cliente Prisma singleton
│   ├── queue/              # Fila BullMQ e conexão Redis
│   └── storage/            # LocalStorageAdapter (abstração compatível com S3)
├── modules/
│   ├── ai/                 # Interface AIProvider, StubProvider e Factory
│   ├── documents/          # Upload, deduplicação SHA-256 e consultas paginadas
│   ├── monitoring/         # Métricas operacionais e saúde da fila
│   ├── processing/         # Worker BullMQ, Job handler, threshold e auditoria
│   └── review/             # Revisão humana com SKIP LOCKED e histórico
└── shared/
    ├── errors/             # Hierarquia de erros tipados
    ├── types/              # DTOs e tipos compartilhados
    └── utils/              # Hash, file-validator e logger com redação de PII
```

---

## Pré-requisitos

- **Node.js**: >= 20.0.0
- **Docker e Docker Compose** (para PostgreSQL e Redis)

---

## Instalação e Execução

### 1. Clone o repositório e instale as dependências

```bash
git clone https://github.com/CelioCleiton40/DOC-Intelligence.git
cd DOC-Intelligence
npm install
```

### 2. Configure as variáveis de ambiente

```bash
cp .env.example .env
```

### 3. Suba os containers do banco e fila

```bash
docker-compose up -d
```

### 4. Execute as migrations do banco de dados

```bash
npx prisma migrate dev --name init
```

### 5. Inicie a aplicação em modo de desenvolvimento

```bash
npm run dev
```

A API estará disponível em `http://localhost:3000`.

---

## Executando os Testes

O projeto conta com **104 testes automatizados** distribuídos em **13 suites**, cobrindo regras de negócio, utilitários, infraestrutura e integração de endpoints:

```bash
# Executar todos os testes
npm test

# Executar testes em modo watch
npm run test:watch

# Executar com relatório de cobertura de código
npm run test:coverage
```

### Cobertura dos Testes

- **`hash.test.ts`**: Determinismo de hash, sensibilidade a byte único, suporte a Buffer e Stream.
- **`file-validator.test.ts`**: Validação de MIME types permitidos, limites de tamanho e sanitização de nomes.
- **`threshold.service.test.ts`**: Avaliação de scores de confiança por tipo e fallback para default (ADR-007).
- **`upload.service.test.ts`**: Fluxo de upload novo, deduplicação SHA-256, rejeição de MIME inválido e idempotência de jobs.
- **`query.service.test.ts`**: Busca por ID, mapeamento DTO, ocultação de campos internos e paginação.
- **`audit.service.test.ts`**: Gravação de tentativas (sucesso/falha) e marcação de `AI_UNAVAILABLE`.
- **`processing.job.test.ts`**: Transições de status `APPROVED` vs `UNDER_REVIEW`, `failure_reason` e auditoria.
- **`review.service.test.ts`**: Todas as ações de revisão (`APPROVED`, `REJECTED`, `REPROCESS`, `MARKED_DUPLICATE`).
- **`monitoring.service.test.ts`**: Cálculo de profundidade da fila, tempo do item mais antigo e taxa de vazão.
- **`local-storage.adapter.test.ts`**: Persistência, leitura e exclusão no disco com paths organizados por data.
- **`ai.factory.test.ts`**: Instanciação dinâmica de providers conforme variável de ambiente.
- **`app.error.test.ts`**: Códigos de erro HTTP e nomes da hierarquia `AppError`.
- **`app.integration.test.ts`**: Testes de integração de rotas Fastify (`/health`, `/monitoring/queue-health`, `/documents/:id`, `/review/queue`).

---

## Verificação e Exemplos de Uso

### 1. Health check
```bash
curl http://localhost:3000/health
```

### 2. Upload de documento (novo)
```bash
curl -X POST http://localhost:3000/documents/upload \
  -F "files=@documento.jpg"
```
*Resposta esperada:*
```json
{
  "batchId": "batch_a1b2c3d4",
  "documents": [
    { "documentId": "c5f3e098-82b1-4f10-bf9d-f6d10e53a34a", "status": "PENDING_PROCESSING", "duplicate": false }
  ]
}
```

### 3. Upload do mesmo documento (deduplicação imediata)
```bash
curl -X POST http://localhost:3000/documents/upload \
  -F "files=@documento.jpg"
```
*Resposta esperada:*
```json
{
  "batchId": "batch_e5f6g7h8",
  "documents": [
    { "documentId": "c5f3e098-82b1-4f10-bf9d-f6d10e53a34a", "status": "DUPLICATE", "duplicate": true, "originalDocumentId": "c5f3e098-82b1-4f10-bf9d-f6d10e53a34a" }
  ]
}
```

### 4. Consultar resultado do documento
```bash
curl http://localhost:3000/documents/c5f3e098-82b1-4f10-bf9d-f6d10e53a34a
```

### 5. Consultar fila de revisão humana
```bash
curl "http://localhost:3000/review/queue?reviewerId=revisor_01&limit=10"
```

### 6. Submeter correção na revisão humana
```bash
curl -X PATCH http://localhost:3000/review/c5f3e098-82b1-4f10-bf9d-f6d10e53a34a \
  -H "Content-Type: application/json" \
  -d '{
    "reviewerId": "revisor_01",
    "action": "APPROVED",
    "correctedFields": { "nome": "Nome Corrigido da Silva", "rg": "1.234.567" },
    "notes": "Corrigido campo nome via conferência visual"
  }'
```

### 7. Consultar saúde da fila
```bash
curl http://localhost:3000/monitoring/queue-health
```

---

## Endpoints da API

| Método | Endpoint | Descrição |
|---|---|---|
| `GET` | `/health` | Verificação de integridade do serviço |
| `POST` | `/documents/upload` | Upload em lote de documentos (multipart/form-data) |
| `GET` | `/documents` | Listagem paginada de documentos com filtro por status |
| `GET` | `/documents/:id` | Detalhes de um documento e dados extraídos |
| `GET` | `/review/queue` | Itens pendentes de revisão com locking pessimista |
| `PATCH` | `/review/:documentId` | Submissão de decisão de revisão humana |
| `GET` | `/monitoring/queue-health` | Métricas operacionais e profundidade da fila |

---

## Registro de Decisões de Arquitetura (ADRs)

Todas as decisões arquiteturais estão formalmente documentadas em [`docs/adrs/`](docs/adrs/):

- [ADR-001 — Escolha do Banco de Dados (PostgreSQL)](docs/adrs/ADR-001-database.md)
- [ADR-002 — Fila de Processamento: BullMQ + Redis](docs/adrs/ADR-002-queue.md)
- [ADR-003 — Provider Pattern para IA](docs/adrs/ADR-003-ai-provider-pattern.md)
- [ADR-004 — Deduplicação por Hash SHA-256 e Limitações](docs/adrs/ADR-004-deduplication.md)
- [ADR-005 — Locking Pessimista com SKIP LOCKED para Revisão Humana](docs/adrs/ADR-005-review-locking.md)
- [ADR-006 — Armazenamento de Arquivos: Disco Local com Interface S3-Ready](docs/adrs/ADR-006-storage.md)
- [ADR-007 — Threshold de Confiança Configurável e Versionado](docs/adrs/ADR-007-confidence-threshold.md)
- [ADR-008 — Dados Sensíveis: LGPD e Sigilo Profissional (OAB)](docs/adrs/ADR-008-sigilo-profissional-e-dados-sensiveis.md)
