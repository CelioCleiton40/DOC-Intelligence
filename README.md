# DOC Intelligence

> **Sistema de inteligência documental para classificação, extração, deduplicação e revisão humana de documentos recebidos por aplicações internas.**

**Autor:** Célio Cleiton  
**Perfil:** Estudante de Engenharia de Software  
**Trilha:** Trilha A — Back-end  

---

## Objetivo da Entrega

Esta implementação não pretende ser o produto monolítico final com todos os canais periféricos. Ela implementa uma **fatia vertical completa, profunda e honesta da Trilha A (Back-end)**, escolhida para demonstrar com excelência o fluxo de **ingestão segura → validação binária → enfileiramento assíncrono → inferência de IA desacoplada → thresholding versionado → persistência relacional → esteira de revisão com locking concorrente → consulta REST com segurança e métricas**.

📄 **[Carta de Fechamento da Entrega (CARTA-DE-FECHAMENTO.md)](file:///c:/Users/cleit/OneDrive/%C3%81rea%20de%20Trabalho/testelamark/DOC-Intelligence/CARTA-DE-FECHAMENTO.md)**  
📊 **[Matriz de Escopo e Limites da Fatia (docs/SCOPE.md)](file:///c:/Users/cleit/OneDrive/%C3%81rea%20de%20Trabalho/testelamark/DOC-Intelligence/docs/SCOPE.md)**  
🤖 **[Registro do Uso de IA & Correções (docs/08-ai-usage.md)](file:///c:/Users/cleit/OneDrive/%C3%81rea%20de%20Trabalho/testelamark/DOC-Intelligence/docs/08-ai-usage.md)**  
📜 **[Histórico Completo de Prompts de Engenharia (prompts/history/)](file:///c:/Users/cleit/OneDrive/%C3%81rea%20de%20Trabalho/testelamark/DOC-Intelligence/prompts/history/)**  

---

## Estrutura da Documentação do Projeto

```
docs/
├── 00-problema-e-escopo.md            # Contexto do escritório, dores e escopo da fatia
├── 01-requisitos.md                  # Requisitos funcionais e não funcionais
├── 02-casos-de-uso.md                # Atores e fluxos detalhados (UC01 a UC05)
├── 03-contrato-da-api.md             # Especificação REST, DTOs e OpenAPI
├── 04-arquitetura.md                 # Arquitetura em camadas e padrões de projeto
├── 05-fluxo-de-processamento.md      # Diagramas de estado e pipeline de dados
├── 06-dados-e-persistencia.md        # Modelo relacional PostgreSQL e SKIP LOCKED
├── 07-riscos-e-nao-feito.md          # Matriz de riscos e limitações conscientes
├── 08-ai-usage.md                    # Registro do uso de IA, erros do agente e correções
├── 09-test-strategy.md               # Pirâmide de testes e testes adversariais
├── SCOPE.md                          # Matriz executiva de escopo
└── adrs/                             # 11 Registros de Decisão de Arquitetura (ADR-001 a 011)
```

---

## Visão Geral da Arquitetura

O **DOC Intelligence** é um serviço back-end para automatizar a ingestão de documentos (imagens e PDFs) recebidos por múltiplos canais (WhatsApp, e-mail, presencial), com classificação, extração de dados via IA, deduplicação exata por hash e fila de conferência humana com locking pessimista.

O sistema possui uma camada rigorosa de **blindagem de segurança por design**:
- **Autenticação JWT Minimalista**: Tokens assinados com `sub`, `role` e `tenantId`, validade curta (`15m`), sem exposição de PII.
- **Autorização RBAC Estrita**: Papéis `ATTENDANT`, `REVIEWER` e `ADMIN` com restrições por rota.
- **Proteção Anti-BOLA/IDOR no Banco**: Consultas filtradas por `tenantId` e `createdById` direto no SQL. Tentativas não autorizadas retornam `404 Not Found`.
- **Defesa em Profundidade no Upload**: Validação de extensão → MIME declarado → **Magic Bytes binários reais** (JPEG, PNG, PDF, WebP) → **Abstração de Antivírus (`FileScanner`)**.
- **Rate Limiting Contextual**: Limitação por `userId` (autenticado) ou `IP` (anônimo), com cotas estritas para upload.
- **Provider Pattern de IA**: Suporte a `StubAIProvider` (testes offline e determinísticos) e `OpenAICompatibleAIProvider` (NVIDIA NIM / OpenAI).
- **Contrato OpenAPI 3.0 / Swagger UI**: Documentação viva em `/docs` com schemas, respostas padronizadas e autenticação Bearer.


---

## Matriz de Segurança OWASP API Top 10

| OWASP Risk | Descrição do Risco | Mitigação Implementada no DOC Intelligence | Suite de Teste |
|---|---|---|---|
| **API1:2023 — BOLA** | Acesso a documentos de outros usuários alterando o ID na URL. | Query filtrada no banco por `tenantId` e `createdById`. Retorno estrito de `404 Not Found`. | `bola.documents.test.ts` |
| **API2:2023 — Broken Authentication** | Tokens forjados, adulterados ou expirados. | `@fastify/jwt` com validação de `iss`, `aud`, `exp (15m)` e rejeição de assinaturas inválidas. | `auth.jwt.test.ts` |
| **API3:2023 — BOPLA** | Exposição de propriedades internas (`storagePath`, raw prompt). | DTOs de saída restritos (`toDocumentDetailDTO`) que omitem dados de infraestrutura. | `query.service.test.ts` |
| **API4:2023 — Unrestricted Resource Consumption** | Exaustão de armazenamento, fila e custos de IA por uploads contínuos. | Rate limiting via `@fastify/rate-limit` (10 req/min para upload) por usuário + limite de 20MB. | `rate-limit.test.ts` |
| **API5:2023 — BFLA (RBAC)** | Atendentes acessando fila de revisão humana ou monitoramento. | PreHandlers `requireRole(['REVIEWER', 'ADMIN'])` retornando `403 Forbidden`. | `rbac.routes.test.ts` |
| **API6:2023 — Unrestricted Access to Sensitive Business Flows** | Fraude na fila de revisão humana ou aprovação forjada. | `reviewerId` extraído **exclusivamente do JWT**, `SELECT FOR UPDATE SKIP LOCKED` e auditoria. | `review.service.test.ts` |
| **API7:2023 — Server Side Request Forgery (SSRF)** | Requisições maliciosas via busca de URLs externas. | Ingestão por URL externa explicitamente desabilitada nesta versão (ADR registrado). | Registrado em ADR |
| **API8:2023 — Security Misconfiguration** | Executáveis mascarados e segredos default em produção. | Validação de Magic Bytes, headers `@fastify/helmet`, CORS restrito e Fail-Fast no startup. | `upload.security.test.ts` |
| **API9:2023 — Improper Inventory Management** | Rotas e parâmetros sem documentação ou contratos divergentes. | OpenAPI 3.0 / Swagger UI em `/docs` como contrato único da API. | `app.integration.test.ts` |
| **API10:2023 — Unsafe Consumption of APIs & Logging** | Prompt Injection via documento e vazamento de PII em logs. | Delimitação `<untrusted_document_content>`, structured JSON output e redação de logs. | `classify-and-extract.md` |

---

## Fatos do Ambiente e Tratamento Arquitetural

| Fato do Ambiente | Impacto / Risco | Tratamento no DOC Intelligence |
|---|---|---|
| **(a) Latência de IA (5–40s) e falhas** | Chamada bloqueante derruba a API. | Processamento assíncrono BullMQ + Redis, retries com backoff e `failure_reason = AI_UNAVAILABLE`. |
| **(b) Arquivos não validados (WhatsApp/câmera)** | Arquivos corrompidos ou malwares disfarçados. | Pipeline: MIME declarado + Magic Bytes binários reais + `FileScanner` + sanitização de nomes. |
| **(c) Reenvio frequente de documentos** | Custo de IA duplicado. | Deduplicação por hash SHA-256 no upload (`status = DUPLICATE`) e `MARKED_DUPLICATE` na revisão. |
| **(d) Dados sensíveis e sigilo OAB** | Violação da LGPD e Estatuto da OAB (Lei 8.906/94). | Redação automática de PII nos logs (`pino.redact`), armazenamento isolado e ADR-008. |
| **(e) Picos de volume (800 docs 9h–11h)** | Sobrecarga de conexões e memória. | API stateless rápida (<50ms), workers com concorrência e monitoramento `GET /monitoring/queue-health`. |
| **(f) Mudança de modelos e prompts** | Quebra de contratos. | Provider Pattern (`AIProvider`), prompts versionados em Markdown e thresholds versionados em JSON. |
| **(g) Revisores simultâneos na fila** | Conflito de concorrência (dois revisores no mesmo doc). | Locking pessimista com `SELECT FOR UPDATE SKIP LOCKED` no PostgreSQL (ADR-005). |

---

## Arquitetura e Princípios de Clean Code

- **Clean Code**: **100% dos arquivos possuem ≤ 140 linhas** com Responsabilidade Única (SRP).
- **Documentação JSDoc Completa**: Todas as funções públicas, interfaces e middlewares documentados.
- **Tipagem Estrita**: TypeScript com `strict: true` e path aliases.

```
src/
├── app.ts                          # Fastify, Helmet, CORS, JWT, RateLimit, Swagger, ErrorHandler
├── server.ts                       # Startup com Fail-Fast de segurança em produção
├── infra/
│   ├── database/                   # Cliente Prisma singleton
│   ├── queue/                      # Fila BullMQ e conexão Redis isolada
│   ├── storage/                    # LocalStorageAdapter (interface S3-ready)
│   ├── security/                   # JWT config, RBAC middleware, FileScanner (anti-malware)
│   └── swagger/                    # OpenAPI 3.0 / Swagger UI
├── modules/
│   ├── ai/                         # Interface AIProvider, StubProvider e Factory
│   ├── documents/                  # Upload com magic bytes, dedup SHA-256 e consultas Anti-BOLA
│   ├── review/                     # Fila humana com SKIP LOCKED e reviewerId autenticado
│   └── monitoring/                 # Métricas operacionais (acesso restrito ADMIN)
├── shared/
│   ├── errors/                     # Hierarquia AppError (400, 401, 403, 404, 409, 422, 429, 500)
│   ├── types/                      # DTOs e tipos compartilhados
│   └── utils/                      # Magic bytes, hash SHA-256, file-validator, security-logger
└── security/__tests__/             # Testes de segurança adversariais (BOLA, RBAC, JWT, RateLimit)
```

---

## Documentação Interativa (Swagger / OpenAPI 3.0)

Acesse a documentação interativa e execute chamadas diretamente pelo navegador:

* **URL:** `http://localhost:3000/docs`
* **Autenticação:** Clique no botão **Authorize** no topo do Swagger e insira `Bearer <seu_token_jwt>`.

---

## Pré-requisitos

- **Node.js**: >= 20.0.0
- **Docker e Docker Compose** (PostgreSQL e Redis)

---

## Instalação e Execução

### 1. Clone o repositório e instale dependências
```bash
git clone https://github.com/CelioCleiton40/DOC-Intelligence.git
cd DOC-Intelligence
npm install
```

### 2. Configure as variáveis de ambiente
```bash
cp .env.example .env
```

### 3. Suba o banco de dados e Redis
```bash
docker-compose up -d
```

### 4. Execute as migrations do Prisma
```bash
npx prisma migrate dev --name init
```

### 5. Inicie a aplicação
```bash
npm run dev
```

### 6. Testando com Documentos Fictícios
O projeto disponibiliza uma pasta [`samples/`](samples/) com documentos de teste 100% fictícios prontos para envio (PDFs válidos, PNGs, JPEGs e um arquivo malicioso disfarçado para testar a rejeição de segurança):
- `samples/rg_ficticio_joao_silva.pdf`
- `samples/cnh_ficticia_maria_oliveira.png`
- `samples/procuracao_ficticia_mariana.pdf`
- `samples/comprovante_residencia_ficticio.jpeg`
- `samples/arquivo_malicioso_disfarcado.pdf`

Consulte o [`samples/README.md`](samples/README.md) para exemplos de chamadas `cURL` e testes via Swagger UI.

---

## O que escolhemos testar e por quê

Em vez de buscar 100% de cobertura cosmética em código trivial, concentramos a suíte de testes nas **áreas de maior risco arquitetural, financeiro e de segurança da aplicação**:

1. **Concorrência e Locks na Revisão (`SELECT FOR UPDATE SKIP LOCKED`)**: Testamos múltiplos revisores consumindo a fila simultaneamente para assegurar que nenhum documento seja revisado em duplicidade nem gere contenção bloqueante.
2. **Segurança de Acesso e Prevenção de BOLA/IDOR**: Testamos que um usuário autenticado não consegue acessar documentos de outro usuário (`404 Not Found`), além da validação rígida de papéis RBAC (`ATTENDANT` vs `REVIEWER`).
3. **Defesa em Profundidade na Ingestão (Magic Bytes & Anti-Malware)**: Testamos a rejeição imediata de arquivos maliciosos mascarados (ex: executáveis com extensão `.pdf` ou arquivos corrompidos).
4. **Deduplicação por Hash SHA-256**: Testamos que o reenvio de um arquivo idêntico reaproveita o resultado anterior sem disparar chamadas redundantes (e custosas) de IA.
5. **Decisão por Threshold e Fallback de Falhas da IA**: Testamos as transições de status (`APPROVED` vs `UNDER_REVIEW`), garantindo que tanto notas baixas (`LOW_CONFIDENCE`) quanto indisponibilidade do provedor (`AI_UNAVAILABLE`) encaminhem o documento com segurança para o humano.

---

## Executando os Testes e CI/CD

O projeto conta com **162 testes automatizados** distribuídos em **25 suites** cobrindo regras de negócio, infraestrutura e ataques deliberados de segurança:

```bash
# Executar todos os testes
npm test

# Executar testes em modo watch
npm run test:watch

# Executar com relatório de cobertura de código
npm run test:coverage
```

### CI/CD Security Workflow
O repositório possui uma pipeline no **GitHub Actions** (`.github/workflows/security-ci.yml`) que valida:
1. `npm audit --audit-level=high` (Auditoria de vulnerabilidades em dependências)
2. `npx tsc --noEmit` (Verificação estrita de tipagem TypeScript)
3. `npm test` (Execução de todas as 25 suites de testes)

---

## Endpoints da API e Exemplos de Uso

| Método | Endpoint | Perfil (RBAC) | Descrição |
|---|---|---|---|
| `GET` | `/health` | Público | Health check do serviço |
| `POST` | `/documents/upload` | `ATTENDANT`, `ADMIN` | Upload de documentos com validação de magic bytes e scanner |
| `GET` | `/documents` | `ATTENDANT`, `REVIEWER`, `ADMIN` | Listagem paginada no escopo do usuário |
| `GET` | `/documents/:id` | `ATTENDANT`, `REVIEWER`, `ADMIN` | Detalhes do documento com proteção Anti-BOLA |
| `GET` | `/review/queue` | `REVIEWER`, `ADMIN` | Fila de revisão humana (`SELECT FOR UPDATE SKIP LOCKED`) |
| `PATCH` | `/review/:documentId` | `REVIEWER`, `ADMIN` | Submissão de decisão pelo revisor autenticado |
| `GET` | `/monitoring/queue-health` | `ADMIN` | Métricas operacionais da fila |

---

## Registro de Decisões de Arquitetura (ADRs)

- [ADR-001 — Escolha do Banco de Dados (PostgreSQL)](docs/adrs/ADR-001-database.md)
- [ADR-002 — Fila de Processamento: BullMQ + Redis](docs/adrs/ADR-002-queue.md)
- [ADR-003 — Provider Pattern para IA](docs/adrs/ADR-003-ai-provider-pattern.md)
- [ADR-004 — Deduplicação por Hash SHA-256 e Limitações](docs/adrs/ADR-004-deduplication.md)
- [ADR-005 — Locking Pessimista com SKIP LOCKED para Revisão Humana](docs/adrs/ADR-005-review-locking.md)
- [ADR-006 — Armazenamento de Arquivos: Disco Local com Interface S3-Ready](docs/adrs/ADR-006-storage.md)
- [ADR-007 — Threshold de Confiança Configurável e Versionado](docs/adrs/ADR-007-confidence-threshold.md)
- [ADR-008 — Dados Sensíveis: LGPD e Sigilo Profissional (OAB)](docs/adrs/ADR-008-sigilo-profissional-e-dados-sensiveis.md)
- [ADR-009 — Autenticação JWT, RBAC e Prevenção de BOLA/IDOR](docs/adrs/ADR-009-authentication-rbac-bola.md)
- [ADR-010 — Defesa em Profundidade no Upload: Magic Bytes e Anti-Malware](docs/adrs/ADR-010-upload-deep-defense-magic-bytes.md)
- [ADR-011 — Rate Limiting e Proteção contra Esgotamento de Recursos](docs/adrs/ADR-011-rate-limiting-resource-protection.md)
