# ADR-006 — Armazenamento de Arquivos: Disco Local com Interface S3-Ready

## Status

Aceito (para MVP)

## Contexto

Documentos recebidos são dados pessoais sensíveis (fato d). O armazenamento precisa ser:

- Seguro: não acessível publicamente
- Auditável: trilha de acesso
- Substituível: a solução de storage pode mudar

## Opções Consideradas

### Sistema de arquivos local sem abstração

Vantagem: zero dependências extras.

Desvantagem: acoplamento direto — mudança para S3 exige refatoração distribuída em vários arquivos.

Descartado.

### S3/GCS desde o MVP

Vantagem: solução de produção desde o início.

Desvantagem: dependência de serviço cloud para rodar localmente; adiciona complexidade de configuração de credenciais ao ambiente de desenvolvimento; não justificado para o volume atual.

Descartado para o MVP.

### Disco local com interface `StorageAdapter`

Uma interface define os métodos `save`, `read`, `delete`. O adapter local implementa em disco. Um futuro `S3StorageAdapter` implementa a mesma interface sem alterar nenhum módulo.

## Decisão

Usar disco local com abstração via interface `StorageAdapter`. A troca para S3/GCS = 1 nova classe + 1 linha de configuração.

## Consequências

### Segurança

- Arquivos salvos em `./storage/` — caminho não exposto na web
- Nome de arquivo no sistema é um UUID; nome original fica apenas no banco
- Acesso ao arquivo só via endpoint autenticado (stream sob demanda)
- Em produção com S3: bucket privado, sem ACL pública, acesso via signed URLs com TTL curto

### Risco conhecido: ausência de criptografia em repouso

Os arquivos em disco local não são criptografados em repouso no MVP.

Dado que o sistema rodará em infraestrutura interna (não cloud pública), o risco é considerado aceitável para o MVP desde que:

- O servidor tenha controle de acesso de sistema operacional adequado
- O disco seja de hardware privado do escritório

Em produção com S3: usar SSE-S3 ou SSE-KMS (criptografia em repouso nativa, sem custo de implementação adicional).

**Este risco é registrado explicitamente e não escondido.**
