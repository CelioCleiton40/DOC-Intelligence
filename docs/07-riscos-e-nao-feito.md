# 07 — Riscos, Limitações e o que NÃO foi Feito

## 1. Filosofia da Entrega

> *"Uma fatia estreita e honesta vale mais do que cinco funcionalidades pela metade."*

O DOC Intelligence foi implementado com foco estrito na **Trilha A (Back-end)**, priorizando a robustez do fluxo de ponta a ponta (upload → enfileiramento → IA → threshold → persistência → concorrência) em vez de acumular funcionalidades periféricas incompletas.

---

## 2. Matriz Executiva de Escopo e Limites da Fatia

| Item / Funcionalidade | Status na Fatia | Motivo da Decisão | Risco Associado | Quando / Como Seria Feito |
|---|---|---|---|---|
| **Pipeline de Ingestão e Upload** | ✅ **Implementado** | Núcleo da fatia vertical. | Sobrecarga em arquivos gigantes. | Já protegido por limite de 10MB e validação de Magic Bytes. |
| **Fila Assíncrona (BullMQ/Redis)** | ✅ **Implementado** | Essencial para desacoplar latência de 5-40s da IA. | Falha no broker Redis. | Em produção: Redis Cluster / Managed ElastiCache com réplicas. |
| **Provider Pattern de IA** | ✅ **Implementado** | Permite alternar modelos sem mexer no core. | Variação de schema entre modelos. | Suporta Stub (testes) e NVIDIA/OpenAI via adaptador genérico. |
| **Deduplicação SHA-256** | ✅ **Implementado** | Reduz custos de IA e tempo de processamento. | Colisão criptográfica (desprezível). | Implementado via índice no PostgreSQL. |
| **Locking de Revisão (SKIP LOCKED)** | ✅ **Implementado** | Garante consistência multi-revisor sem race condition. | Locks prolongados se a sessão cair. | Adicionar timeout de lease de lock na Fase 2. |
| **Interface Gráfica (UI/SPA)** | ❌ **Fora do escopo** | Trilha A é 100% focada em engenharia back-end. | Ausência de interface visual para usuário leigo. | Fase 2: Front-end React/Next.js consumindo a API documentada em OpenAPI. |
| **Integração Real com WhatsApp / E-mail** | ❌ **Fora do escopo** | São canais de entrada externos que alimentam o endpoint HTTP. | Dependência de credenciais e webhooks de terceiros (Meta/Twilio). | Fase 2: Microsserviço de Webhook Ingestion que dispara `POST /documents/upload`. |
| **Armazenamento em Nuvem S3/GCS** | 🟡 **Adapter Pronto (Local)** | O MVP utiliza adapter local isolado para facilitar execução e avaliação local. | Falta de escalabilidade em múltiplos nós de worker em máquinas distintas. | Bastará implementar `S3StorageAdapter` implementando o contrato `StorageAdapter`. |
| **Identity Provider / SSO Corporativo** | 🟡 **Placeholder JWT/RBAC** | O enunciado dispensou autenticação complexa de produção. | Tokens estáticos em ambiente de teste. | Integração com OAuth2/OIDC (Auth0, Keycloak ou Azure AD) na esteira corporativa. |
| **Motor OCR com Visão Computacional Pesada** | 🟡 **IA Generativa / Extrator** | O sistema utiliza a capacidade nativa multimodal/LLM do provider de IA. | Documentos com caligrafia ilegível ou rasuras extremas. | Adicionar pipeline híbrido OCR (Tesseract / AWS Textract) pré-LLM na Fase 2. |
| **Antivírus Corporativo (ClamAV Daemon)** | 🟡 **Interface Plugável (Noop)** | Evita dependência pesada de daemon binário nos testes de avaliação. | Upload de zero-days não detectados por magic bytes. | Ativar `ClamAVScanner` em container dedicado em staging/produção. |

---

## 3. Principais Riscos Técnicos e Mitigações

1. **Risco de Timeout / Esgotamento de Conexões com Provedor de IA**:
   - *Mitigação*: Workers com concorrência limitada (ex: 5 workers simultâneos), backoff exponencial e Dead Letter Queue no BullMQ.
2. **Risco de Injeção de Prompts via Conteúdo Documental**:
   - *Mitigação*: Delimitação estrita do conteúdo do documento como bloco de dados puro dentro da mensagem de usuário, com System Prompt rígido impondo retorno exclusivo de JSON validado por schema Zod.
3. **Risco de Violação de Sigilo OAB / LGPD**:
   - *Mitigação*: Redação automática de PII nos logs da aplicação e armazenamento isolado de binários com nomes UUID não rastreáveis.
