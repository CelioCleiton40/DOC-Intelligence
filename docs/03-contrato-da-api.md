# 03 — Contrato da API REST

A API foi projetada segundo os princípios RESTful, com validação de schemas em tempo de execução via Zod, documentação interativa Swagger/OpenAPI e controle de acesso via JWT/RBAC.

---

## 1. Endpoints de Documentos

### `POST /documents/upload`
- **Autenticação**: Bearer JWT (Roles: `ATTENDANT`, `ADMIN`)
- **Content-Type**: `multipart/form-data`
- **Parâmetros**: `file` (Buffer binário, max 10MB)
- **Respostas**:
  - `202 Accepted`: Documento enfileirado para processamento assíncrono.
  ```json
  {
    "documentId": "c56a4180-65aa-42ec-a945-5fd21dec0538",
    "status": "PENDING",
    "fileName": "cnh_frente.pdf",
    "fileSize": 1048576,
    "sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    "deduplicated": false,
    "createdAt": "2026-08-31T03:00:00.000Z"
  }
  ```
  - `201 Created`: Documento identificado como duplicado (resultado reaproveitado imediatamente).
  - `400 Bad Request`: Arquivo corrompido, formato não suportado ou violação de *magic bytes*.
  - `413 Payload Too Large`: Arquivo excede 10MB.
  - `429 Too Many Requests`: Limite de taxa de requisições excedido.

---

### `GET /documents/:id`
- **Autenticação**: Bearer JWT
- **Respostas**:
  - `200 OK`:
  ```json
  {
    "id": "c56a4180-65aa-42ec-a945-5fd21dec0538",
    "filename": "cnh_frente.pdf",
    "mimeType": "application/pdf",
    "fileSize": 1048576,
    "status": "APPROVED",
    "failureReason": null,
    "createdAt": "2026-08-31T03:00:00.000Z",
    "updatedAt": "2026-08-31T03:00:08.000Z",
    "result": {
      "documentType": "CNH",
      "confidenceScore": 0.94,
      "suggestedFilename": "cnh_joao_silva.pdf",
      "extractedFields": {
        "nome": "João da Silva",
        "cpf": "123.456.789-00",
        "numero_registro": "12345678900",
        "categoria": "AB"
      },
      "provider": "nvidia",
      "modelVersion": "meta/llama-3.1-70b-instruct",
      "promptVersion": "v1.0.0"
    }
  }
  ```
  - `404 Not Found`: Documento inexistente ou pertencente a outro usuário (Anti-BOLA).

---

### `GET /documents`
- **Autenticação**: Bearer JWT
- **Query Params**: `status` (opcional), `page` (default 1), `limit` (default 20)
- **Resposta**: Lista paginada de documentos com metadados e resultados.

---

## 2. Endpoints de Revisão Humana

### `GET /review/queue`
- **Autenticação**: Bearer JWT (Roles: `REVIEWER`, `ADMIN`)
- **Query Params**: `limit` (default 10)
- **Descrição**: Retorna o lote de documentos com status `NEEDS_REVIEW` protegidos por lock transacional.

---

### `POST /review/:id/decision`
- **Autenticação**: Bearer JWT (Roles: `REVIEWER`, `ADMIN`)
- **Body**:
  ```json
  {
    "action": "APPROVE | REJECT | CORRECT",
    "notes": "Comprovante válido com endereço conferido manualmente",
    "correctedType": "COMPROVANTE_RESIDENCIA",
    "correctedFields": {
      "titular": "João da Silva",
      "cep": "01310-100"
    }
  }
  ```
- **Resposta**: `200 OK` com o documento atualizado e registro de auditoria.

---

## 3. Endpoints de Monitoramento e Saúde

- `GET /health`: Healthcheck básico (serviço ativo).
- `GET /monitoring/queue-health`: Estatísticas em tempo real da fila BullMQ e latência média.
- `GET /monitoring/metrics`: Métricas de taxa de aprovação automática por tipo documental.
