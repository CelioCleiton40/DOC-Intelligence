# ADR-008 — Dados Sensíveis: LGPD e Sigilo Profissional (OAB)

## Status

Aceito (com riscos conhecidos registrados)

## Contexto

Os documentos processados por este sistema são dados pessoais (fato d do enunciado). Parte deles — RG, CNH, CPF — são dados pessoais sensíveis segundo a LGPD.

Mas há uma camada adicional específica para o ambiente de um escritório de advocacia: parte dos documentos processados pode estar relacionada a processos judiciais, procurações, contratos e outros documentos cobertos pelo **sigilo profissional do advogado**, conforme o Estatuto da OAB (Lei 8.906/94, art. 7º, II) e o Código de Ética da OAB.

O sigilo profissional vai além da LGPD: ele não pode ser quebrado mesmo com autorização do titular dos dados, e sua violação tem consequências disciplinares e penais.

Isso afeta o design de segurança do sistema de formas que a LGPD genérica não cobriria sozinha.

## Decisão e Medidas Implementadas no MVP

### 1. Logs sem dados de conteúdo

O logger usa `pino` com campo `redact` configurado para remover campos sensíveis mesmo que acidentalmente passados como contexto.

Campos redactados: `extractedFields`, `cpf`, `rg`, `nome`, `data_nascimento`, `correctedFields`.

Campos de conteúdo de documentos **nunca** são logados, apenas metadados operacionais (IDs, status, durações).

### 2. Storage não público

Arquivos salvos em caminho interno não exposto na web. Acesso apenas via endpoint autenticado com stream sob demanda.

Nome original do arquivo não é usado no filesystem (apenas UUID) — evita vazar informações do nome no nível de sistema de arquivos.

### 3. Campos extraídos no banco, não em logs ou cache

`extracted_fields` em `ProcessingResult` é o único local onde os dados extraídos existem no sistema. Acesso ao banco é controlado por credenciais de serviço.

### 4. API interna (não exposta à internet)

O sistema é consumido apenas por sistemas internos do escritório (enunciado: "não por um navegador anônimo na internet aberta"). CORS bloqueado por padrão. Autenticação por API key (placeholder no MVP).

## Riscos Conhecidos e Caminho Futuro

### Risco 1: Ausência de criptografia em repouso

Arquivos no disco local e dados no PostgreSQL não são criptografados em repouso no MVP.

**Severidade**: Alta para dados de sigilo profissional.

**Mitigação em produção**:
- Storage: usar S3 com SSE-KMS (criptografia gerenciada por chave)
- Banco: PostgreSQL com TDE (Transparent Data Encryption) ou uso de extensão `pgcrypto` para campos críticos
- Disco: full-disk encryption (LUKS no Linux) no servidor

Este risco é aceito conscientemente para o MVP em ambiente interno controlado.

### Risco 2: Autenticação placeholder

API key simples não é suficiente para produção com dados de sigilo profissional.

**Mitigação em produção**: OAuth 2.0 client credentials para sistemas internos, ou mTLS para comunicação serviço-a-serviço. Controle de acesso por escopo (leitura vs. revisão vs. admin).

### Risco 3: Dados enviados ao provider de IA de terceiro

Quando o sistema usar um provider real (OpenAI, Gemini, Claude), os documentos — incluindo dados pessoais sensíveis e potencialmente material sob sigilo profissional — serão enviados a um terceiro.

**Exigências mínimas antes de ativar um provider real**:
- DPA (Data Processing Agreement) assinado com o provider
- Confirmação de que o provider não usa os dados para treinar modelos
- Análise jurídica sobre compatibilidade com o sigilo profissional da OAB
- Ciência e autorização do responsável jurídico do escritório

Este ponto **não é apenas técnico** e requer decisão da liderança do escritório antes da Fase 2.
