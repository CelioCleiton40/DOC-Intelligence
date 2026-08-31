# Matriz de Escopo da Fatia Vertical — DOC Intelligence

Este documento detalha de forma explícita e transparente o que foi implementado na fatia vertical da Trilha A e o que foi deliberadamente deixado para fases posteriores.

---

## 1. Escopo Implementado na Fatia Vertical

| Recurso / Componente | Descrição Técnica | Status |
|---|---|---|
| **Ingestão HTTP Multipart** | Endpoint `POST /documents/upload` com validação de payload (< 10MB) | ✅ Completo |
| **Validação Profunda (Magic Bytes)** | Identificação de assinaturas binárias reais para PDF, PNG e JPEG | ✅ Completo |
| **Sanitização de Arquivos** | Remoção de caracteres inseguros e prevenção de Directory Traversal | ✅ Completo |
| **Deduplicação de Processamento** | Cálculo de SHA-256 e reaproveitamento de resultados anteriores | ✅ Completo |
| **Fila Assíncrona e Workers** | BullMQ sobre Redis com controle de concorrência, retries e backoff | ✅ Completo |
| **Provider Pattern de IA** | Desacoplamento da camada de IA com suporte a Stub, NVIDIA NIM e OpenAI | ✅ Completo |
| **Avaliação por Threshold** | Limiares de aprovação configuráveis e versionados por tipo documental | ✅ Completo |
| **Esteira de Revisão Humana** | Status `NEEDS_REVIEW` com transições de aprovação, rejeição e correção | ✅ Completo |
| **Concorrência Segura na Revisão** | `SELECT FOR UPDATE SKIP LOCKED` eliminando colisão entre revisores | ✅ Completo |
| **Persistência Relacional** | PostgreSQL estruturado via Prisma ORM com chaves e índices | ✅ Completo |
| **Trilha de Auditoria** | Tabela `audit_logs` registrando todas as ações de usuários e do sistema | ✅ Completo |
| **Consulta e Filtragem REST** | Endpoints `GET /documents` e `GET /documents/:id` com paginação | ✅ Completo |
| **Segurança e Anti-BOLA** | Isolamento por `userId`, JWT, RBAC por rotas e Rate Limiting ativo | ✅ Completo |
| **Redação de PII nos Logs** | Interceptador nos logs Pino para mascarar CPF, RG e dados sensíveis | ✅ Completo |
| **Monitoramento Operacional** | Endpoints de healthcheck e métricas de fila (`/monitoring/queue-health`) | ✅ Completo |

---

## 2. O que NÃO foi feito (Fora do Escopo da Fatia)

| Item | Status | Justificativa | Risco Mitigado | Próximo Passo (Roadmap) |
|---|---|---|---|---|
| **Interface Gráfica (UI)** | ❌ Fora | O teste é focado na **Trilha A (Back-end)**. O contrato da API está 100% documentado em Swagger/OpenAPI. | Nenhum para a Trilha A. | Criar SPA em React/Next.js na Fase 2. |
| **Webhooks WhatsApp / E-mail** | ❌ Fora | Requer credenciais corporativas externas e ambientes de homologação de terceiros. | Nenhum no escopo da API core. | Microsserviço receptor de webhooks enviando para a API. |
| **Storage S3/GCS Distribuído** | 🟡 Adapter | Mantido `LocalStorageAdapter` para rodar 100% local sem dependências de nuvem paga. | Limitação de multi-instâncias em servidores distintos. | Implementar `S3StorageAdapter` via AWS SDK. |
| **Auth Corporativa (OAuth/SSO)** | 🟡 Placeholder | O enunciado dispensou autenticação completa de produção. Foi criado JWT/RBAC leve. | Token mock em testes locais. | Plugar Auth0 / Keycloak / OIDC. |
| **Daemon ClamAV em Produção** | 🟡 Noop Adapter | Evitar obrigatoriedade de instalar o daemon binário de antivírus na máquina do avaliador. | Protegido por validação de Magic Bytes. | Ativar container `clamd` em docker-compose de staging. |
| **OCR Local Especializado** | 🟡 IA Multimodal | Delegado para LLM / Vision do provider configurado. | Dependência de imagens de qualidade mínima. | Pipeline Tesseract / AWS Textract pré-LLM. |
