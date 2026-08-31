# Documentos de Amostra Fictícios para Testes

Este diretório contém **arquivos de teste 100% fictícios** (com assinaturas binárias e magic bytes reais) criados para permitir que a banca avaliadora e desenvolvedores testem manualmente todos os fluxos da API do **DOC Intelligence** (upload, deduplicação, inferência, thresholding e rejeição por segurança).

Nenhum arquivo contém dados reais de clientes, pessoas físicas ou do escritório, em estrito cumprimento às diretrizes de privacidade e ao edital de seleção.

---

## 📁 Arquivos Disponíveis

| Arquivo | Formato Real | Magic Bytes | Finalidade do Teste |
|---|---|---|---|
| `rg_ficticio_joao_silva.pdf` | PDF Válido | `%PDF-1.4` (`25 50 44 46`) | Testar ingestão de identidade com campos estruturados |
| `procuracao_ficticia_mariana.pdf` | PDF Válido | `%PDF-1.4` (`25 50 44 46`) | Testar classificação de documento jurídico e campos de poderes |
| `cnh_ficticia_maria_oliveira.png` | PNG Válido | `89 50 4E 47` | Testar upload e validação de imagens em formato PNG |
| `comprovante_residencia_ficticio.jpeg` | JPEG Válido | `FF D8 FF` | Testar upload de fotos de celular (JPEG/JPG) |
| `arquivo_malicioso_disfarcado.pdf` | Executável MZ (`.exe`) | `4D 5A` (`MZ`) | **Teste de Segurança**: comprova que a API rejeita arquivos perigosos mascarados com extensão falsa |

---

## 🚀 Como Testar via Terminal (cURL)

### 1. Upload de Documento Válido
```bash
curl -X POST http://localhost:3000/documents/upload \
  -H "Authorization: Bearer <SEU_TOKEN_JWT>" \
  -F "file=@samples/rg_ficticio_joao_silva.pdf"
```

### 2. Teste de Deduplicação SHA-256 (Reenviar o mesmo arquivo)
Envie o mesmo comando acima novamente. O sistema responderá imediatamente com status de deduplicação sem acionar a IA:
```json
{
  "documentId": "...",
  "status": "APPROVED",
  "duplicate": true
}
```

### 3. Teste de Segurança (Arquivo Malicioso Disfarçado)
```bash
curl -X POST http://localhost:3000/documents/upload \
  -H "Authorization: Bearer <SEU_TOKEN_JWT>" \
  -F "file=@samples/arquivo_malicioso_disfarcado.pdf"
```
*Resposta esperada:* `400 Bad Request` ou `422 Unprocessable Entity` com erro de assinatura binária / magic bytes inválidos.

---

## 🌐 Como Testar via Swagger UI

1. Abra `http://localhost:3000/docs` no navegador.
2. Clique em **Authorize** e insira o Bearer Token.
3. No endpoint `POST /documents/upload`, clique em **Try it out**.
4. Selecione qualquer arquivo da pasta `samples/` e clique em **Execute**.
