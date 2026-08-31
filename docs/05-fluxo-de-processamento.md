# 05 — Fluxo de Processamento e Ciclo de Vida do Documento

## 1. Diagrama de Estados do Documento

```mermaid
stateDiagram-v2
    [*] --> PENDING: Upload realizado & validado
    PENDING --> PROCESSING: Worker consome job da fila
    
    state PROCESSING {
        [*] --> AI_INFERENCE: Envia ao AIProvider
        AI_INFERENCE --> EVALUATE_THRESHOLD: Recebe confiança & campos
        EVALUATE_THRESHOLD --> AUTO_APPROVED: Score >= Threshold
        EVALUATE_THRESHOLD --> TO_REVIEW: Score < Threshold
    }
    
    AUTO_APPROVED --> APPROVED: Grava resultado & auditoria
    TO_REVIEW --> NEEDS_REVIEW: failure_reason = LOW_CONFIDENCE
    PROCESSING --> NEEDS_REVIEW: Falha na IA (failure_reason = AI_UNAVAILABLE)
    
    state NEEDS_REVIEW {
        [*] --> IN_REVIEW: Lock adquirido (SKIP LOCKED)
        IN_REVIEW --> APPROVED: Revisor aprova / corrige campos
        IN_REVIEW --> REJECTED: Revisor rejeita documento
    }
    
    APPROVED --> [*]
    REJECTED --> [*]
```

---

## 2. Passo a Passo do Pipeline

### Passo 1: Ingestão e Validação Estrita
- O cliente envia `POST /documents/upload`.
- O middleware inspeciona os primeiros bytes do arquivo (*magic bytes*). Arquivos executáveis ou corrompidos mascarados como `.pdf` são rejeitados com `400 BAD_REQUEST`.
- O buffer passa pelo `FileScanner` (suporte a ClamAV / Noop local).

### Passo 2: Deduplicação por Hash Criptográfico
- O hash `SHA-256` é calculado sobre o buffer bruto.
- O banco é consultado: se já existe documento aprovado com o mesmo hash, o sistema reutiliza a classificação e extração anteriores, economizando a chamada ao modelo de IA.

### Passo 3: Enfileiramento e Resposta Imediata
- O arquivo é gravado no storage com nome UUID sanitizado.
- O registro é inserido no PostgreSQL com status `PENDING`.
- O job é enviado para a fila Redis BullMQ com retry exponencial (3 tentativas).
- A API retorna imediatamente `202 Accepted` com o `documentId`.

### Passo 4: Inferência e Thresholding
- O worker carrega o binário e invoca o `AIProvider` ativo.
- O retorno contém o tipo identificado (`RG`, `CNH`, `PROCURACAO`, etc.) e o `confidenceScore`.
- O `ThresholdService` consulta a tabela versionada de thresholds.
- Se o score superar o limiar exigido, o status passa para `APPROVED`. Caso contrário, passa para `NEEDS_REVIEW`.

### Passo 5: Fila de Revisão Humana Concorrente
- Documentos que demandam revisão são consultados por revisores via `GET /review/queue`.
- A consulta usa `SELECT ... FOR UPDATE SKIP LOCKED`, permitindo múltiplos advogados/revisores trabalharem em paralelo sem que dois revisores recebam a mesma tarefa.
- A decisão do revisor é registrada com trilha de auditoria imutável.
