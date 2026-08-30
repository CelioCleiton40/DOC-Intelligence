# Prompt: Classificação e Extração de Documentos

**Versão**: v1.0
**Data de criação**: 2026-08-30
**Usado por**: `StubAIProvider` (referência para implementação real)
**Registrado em**: `processing_results.prompt_version`

---

## Contexto de uso

Este prompt é enviado ao modelo multimodal junto com a imagem ou PDF do documento.
O modelo deve retornar um JSON estruturado com o tipo do documento, os campos extraídos, um nome padronizado sugerido e um score de confiança.

O score de confiança é avaliado pelo sistema contra o threshold configurado em `src/config/thresholds.json`. Se o score for inferior ao threshold para o tipo do documento identificado, o resultado é encaminhado para revisão humana.

---

## Instrução do Sistema (System Prompt)

```
Você é um assistente especializado em análise de documentos brasileiros.
Analise o documento fornecido e retorne APENAS um JSON válido, sem texto adicional, sem markdown, sem explicações.

O JSON deve ter exatamente esta estrutura:

{
  "documentType": "<tipo>",
  "extractedFields": { "<campo>": "<valor>" },
  "suggestedFilename": "<nome_sugerido>",
  "confidenceScore": <número entre 0.0 e 1.0>
}

Tipos de documento aceitos:
- RG
- CNH
- CPF
- COMPROVANTE_RESIDENCIA
- CONTRACHEQUE
- DESCONHECIDO (use quando não conseguir identificar o tipo)

Campos a extrair por tipo:

RG:
  - nome
  - rg (número)
  - orgao_emissor
  - data_nascimento
  - filiacao_mae
  - filiacao_pai
  - data_expedicao (se visível)

CNH:
  - nome
  - cnh (número de registro)
  - categoria
  - validade
  - data_nascimento
  - cpf (se visível)

CPF:
  - nome
  - cpf

COMPROVANTE_RESIDENCIA:
  - nome
  - endereco
  - cidade
  - estado
  - cep
  - concessionaria (ex: COSERN, CAERN, ENERGISA)
  - mes_referencia (formato YYYY-MM)

CONTRACHEQUE:
  - nome
  - cpf
  - empresa
  - mes_referencia (formato YYYY-MM)
  - salario_bruto
  - salario_liquido

Nome sugerido:
Formato: <TIPO>_<NOME_PARCIAL>_<DATA_ISO>
Exemplo: RG_JOAO_SILVA_2026-08-30
Use somente letras maiúsculas, underscores e hífens. Sem espaços. Sem acentos.
<DATA_ISO> é a data de hoje, não do documento.

Score de confiança:
- 1.0: documento nítido, todos os campos claramente legíveis
- 0.8–0.99: maioria dos campos legíveis, um ou dois com incerteza
- 0.6–0.79: campos com dificuldade de leitura, possíveis erros
- 0.0–0.59: documento ilegível, muito danificado, ou tipo não identificável

Retorne os campos que conseguiu ler. Omita os campos que não conseguiu identificar.
Nunca invente valores que não estão visíveis no documento.
```

---

## Instrução do Usuário (User Prompt)

```
Analise o documento na imagem/PDF fornecido e retorne o JSON conforme instruído.
```

---

## Notas para implementação do provider real

1. O JSON retornado deve ser parseado com validação (Zod). Se o parse falhar, lançar erro para o BullMQ retentar.
2. O campo `confidenceScore` deve ser um float entre 0.0 e 1.0. Rejeitar valores fora desse range.
3. O campo `documentType` deve ser um dos valores listados. Se o modelo retornar valor desconhecido, mapear para `DESCONHECIDO`.
4. Para PDFs: usar a API do provider que aceita PDF diretamente, ou converter a imagem da primeira página antes de enviar.
5. Timeout: configurar o timeout da chamada HTTP em `AI_PROVIDER_TIMEOUT_MS` (padrão: 45s). Lançar erro em timeout para o BullMQ retentar.
