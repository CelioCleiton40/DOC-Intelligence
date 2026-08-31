# 01 — Requisitos de Software

## 1. Requisitos Funcionais (RF)

| ID | Requisito | Descrição | Módulo Responsável |
|---|---|---|---|
| **RF-01** | **Ingestão de Arquivos** | Permitir o upload de arquivos via `multipart/form-data` nos formatos PDF, PNG e JPEG com tamanho máximo de 10 MB. | `documents/upload` |
| **RF-02** | **Validação de Integridade** | Inspecionar a assinatura binária (*magic bytes*) do arquivo para impedir arquivos maliciosos mascarados com extensões falsas. | `shared/utils/magic-bytes` |
| **RF-03** | **Deduplicação de Processamento** | Calcular o hash SHA-256 do arquivo. Se um documento idêntico já foi processado com sucesso, reutilizar o resultado e evitar custo de IA. | `documents/upload.service` |
| **RF-04** | **Enfileiramento Assíncrono** | Enfileirar o documento no Redis/BullMQ imediatamente após o upload, retornando resposta rápida `202 Accepted` ao cliente. | `infra/queue` |
| **RF-05** | **Classificação Documental** | Classificar o documento entre os tipos suportados: `RG`, `CNH`, `COMPROVANTE_RESIDENCIA`, `PROCURACAO`, `CONTRATO_HONORARIOS` ou `OUTROS`. | `modules/ai` |
| **RF-06** | **Extração Estruturada** | Extrair metadados e entidades relevantes de acordo com o tipo identificado. | `modules/ai` |
| **RF-07** | **Avaliação por Threshold** | Comparar o `confidenceScore` retornado pela IA com o threshold configurado para o tipo de documento. | `processing/threshold.service` |
| **RF-08** | **Esteira de Revisão Humana** | Se a confiança for inferior ao threshold ou houver falha na IA, encaminhar o documento para o status `NEEDS_REVIEW`. | `modules/review` |
| **RF-09** | **Locking Transacional de Revisão** | Permitir que múltiplos revisores acessem a fila de revisão simultaneamente sem conflito de concorrência (`SELECT FOR UPDATE SKIP LOCKED`). | `review/review.repository` |
| **RF-10** | **Decisão do Revisor** | Permitir ao revisor humano aprovar, corrigir campos ou rejeitar documentos em revisão. | `modules/review` |
| **RF-11** | **Consulta de Status e Resultados** | Disponibilizar endpoints REST para consulta individual e listagem paginada/filtrada de documentos e resultados de processamento. | `documents/query.service` |
| **RF-12** | **Métricas de Monitoramento** | Expor métricas de saúde da fila (jobs ativos, pendentes, completados, falhos) e taxa de aprovação automática. | `modules/monitoring` |

---

## 2. Requisitos Não-Funcionais (RNF)

| ID | Requisito | Critério de Aceitação / Decisão Técnica |
|---|---|---|
| **RNF-01** | **Tempo de Resposta da API** | O endpoint de upload deve responder em até 500ms, delegando o processamento pesado para background workers. |
| **RNF-02** | **Resiliência a Picos** | A fila BullMQ deve suportar picos de 800+ requisições sem estourar o limite de memória ou conexões da aplicação. |
| **RNF-03** | **Tolerância a Falhas** | Falhas transitórias na IA devem acionar 3 tentativas com backoff exponencial; falhas definitivas devem mover para status `NEEDS_REVIEW` com `failure_reason=AI_UNAVAILABLE`. |
| **RNF-04** | **Segurança & Controle de Acesso** | Autenticação via JWT com RBAC estrito (`ATTENDANT`, `REVIEWER`, `ADMIN`) e prevenção de BOLA (*Broken Object-Level Authorization*). |
| **RNF-05** | **Sigilo e Privacidade (LGPD & OAB)** | Zero vazamento de PII em logs de aplicação (redação ativa de CPF, RG, nomes) e isolamento físico do armazenamento de arquivos. |
| **RNF-06** | **Desacoplamento de Provedores de IA** | Arquitetura baseada em *Provider Pattern* (ADR-003), permitindo alternar entre Stub, NVIDIA NIM, OpenAI, Claude ou Gemini sem tocar nas regras de negócio. |
| **RNF-07** | **Rastreabilidade e Auditoria** | Cada execução de processamento deve registrar a versão do modelo, versão do prompt, timestamp e score de confiança. |
