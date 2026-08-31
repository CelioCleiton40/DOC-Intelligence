# 02 — Casos de Uso do Sistema

## Atores do Sistema

- **Atendente / Sistema Ingestor (`ATTENDANT`)**: Realiza upload de documentos e consulta o status de seus próprios envios.
- **Revisor Jurídico (`REVIEWER`)**: Visualiza documentos pendentes de revisão, aprova, rejeita ou corrige dados extraídos.
- **Administrador (`ADMIN`)**: Acessa métricas de filas, taxa de aprovação automática, saúde do sistema e todos os documentos.
- **Worker de Processamento (Sistema)**: Consome jobs da fila assíncrona, invoca a IA, avalia thresholds e atualiza o banco de dados.

---

## UC01 — Ingestão de Documento (Upload)

- **Ator Primário**: Atendente / Cliente
- **Pré-condições**: Usuário autenticado com token JWT válido.
- **Fluxo Principal**:
  1. Usuário envia requisição `POST /documents/upload` com arquivo binário multipart.
  2. O sistema valida o tamanho (< 10MB) e verifica os *magic bytes* para assegurar que é PDF/PNG/JPEG legítimo.
  3. O scanner anti-malware inspeciona o buffer.
  4. O sistema calcula o hash SHA-256 do arquivo.
  5. O sistema verifica se já existe documento com o mesmo hash e status `APPROVED` ou `PROCESSED`.
     - **Extensão A (Documento Duplicado)**: O sistema cria o registro vinculado ao resultado já existente, com flag de deduplicação, evitando enfileirar job de IA. Retorna `201 Created` imediatamente.
  6. O arquivo físico é persistido no storage isolado e o metadado é salvo no PostgreSQL com status `PENDING`.
  7. O job de processamento é postado na fila BullMQ (`document-processing`).
  8. O sistema retorna `202 Accepted` contendo `documentId`, `status` e `estimatedWaitTime`.

---

## UC02 — Processamento Assíncrono e Classificação por IA

- **Ator Primário**: Worker de Processamento (BullMQ)
- **Pré-condições**: Job disponível na fila.
- **Fluxo Principal**:
  1. Worker consome job e altera status do documento para `PROCESSING`.
  2. O worker carrega o arquivo do storage e invoca o `AIProvider` configurado (`StubAIProvider` ou `OpenAICompatibleAIProvider`).
  3. A IA retorna classificação (`documentType`), campos estruturados (`extractedFields`), nome sugerido e `confidenceScore`.
  4. O `ThresholdService` busca o valor mínimo exigido para aquele tipo documental (ex: RG = 0.85).
  5. **Se `confidenceScore >= threshold`**:
     - O documento é marcado como `APPROVED` (aprovação automática).
     - Os resultados são salvos em `processing_results` e `audit_logs`.
  6. **Se `confidenceScore < threshold`**:
     - O documento é marcado como `NEEDS_REVIEW` com `failure_reason = LOW_CONFIDENCE`.
     - O documento é disponibilizado na fila de revisão humana.

---

## UC03 — Revisão Humana Concorrente

- **Ator Primário**: Revisor Jurídico (`REVIEWER`)
- **Pré-condições**: Documentos no status `NEEDS_REVIEW`.
- **Fluxo Principal**:
  1. Revisor solicita o próximo item da fila: `GET /review/queue`.
  2. O repositório executa query protegida com locking pessimista (`SELECT FOR UPDATE SKIP LOCKED`), garantindo que outros revisores simultâneos não recebam o mesmo documento.
  3. O revisor analisa o arquivo e as sugestões da IA.
  4. Revisor submete a decisão via `POST /review/:id/decision` (ação: `APPROVE`, `REJECT` ou `CORRECT` com novos campos).
  5. O documento é atualizado no banco de dados, o log de auditoria é gravado e o lock é liberado.

---

## UC04 — Consulta de Status e Extrações

- **Ator Primário**: Atendente / Revisor / Administrador
- **Fluxo Principal**:
  1. Usuário faz requisição `GET /documents/:id`.
  2. O middleware verifica regras Anti-BOLA: atendentes só visualizam seus próprios uploads; administradores e revisores visualizam qualquer documento.
  3. O sistema retorna o DTO sanitizado contendo status atual, histórico de processamento e dados extraídos (sem vazar paths internos de disco).
