# ADR-001 — Escolha do Banco de Dados Relacional (PostgreSQL)

## Status

Aceito

## Contexto

O sistema **DOC Intelligence** necessita armazenar e gerenciar:
1. **Metadados dos documentos**: registros de upload, hashes SHA-256 únicos para deduplicação, tamanho, MIME type e identificadores de tenant/usuário (Anti-BOLA).
2. **Resultados extraídos por IA**: tipo de documento classificado, score de confiança, threshold aplicado, versão do modelo/prompt e campos estruturados variáveis (JSONB).
3. **Fila de conferência humana**: esteira de revisão com múltiplos operadores concorrentes (conforme fato *g* do enunciado), exigindo controle estrito de concorrência sem race conditions.
4. **Trilha de auditoria e tentativas**: histórico de processamento, transições de status e ações de revisão com integridade referencial rígida.

---

## Alternativas Consideradas

### 1. SQLite (Arquivo Local)

- **Vantagens**:
  - Zero dependência externa de infraestrutura ou containers;
  - Setup trivial para protótipos rápidos e testes isolados.
- **Por que foi descartado**:
  - **Bloqueio em nível de banco (*Database-level Locking*)**: No SQLite, operações de escrita bloqueiam o arquivo de banco inteiro. Em um cenário com múltiplos workers do BullMQ processando em paralelo e revisores humanos submetendo correções simultaneamente, ocorreria saturação de erros `SQLITE_BUSY`.
  - **Inviabilidade para escala horizontal**: Impossibilita a execução de múltiplos pods/instâncias da API e workers distribuídos, violando os requisitos de resiliência e escala a picos (fato *e*).

### 2. MongoDB / Bancos NoSQL Baseados em Documentos

- **Vantagens**:
  - Schema flexível nativo para acomodar variações nos campos extraídos de diferentes documentos (`extracted_fields`).
- **Por que foi descartado**:
  - **Ausência de Locking Transacional de Linha (`SELECT FOR UPDATE SKIP LOCKED`)**: O MongoDB não oferece primitivas relacionais diretas de lock pessimista não-bloqueante por linha em consultas paginadas de forma nativa e atômica com o mesmo nível de isolamento ACID do PostgreSQL. Isso aumentaria a complexidade de implementação da fila de revisão (exigindo mecanismos complexos de leases/heartbeats e locks distribuídos com Redis).
  - **Perda de Integridade Referencial**: Relações críticas entre `Document`, `ProcessingResult`, `ProcessingAttempt` e `ReviewAction` se beneficiam enormemente de *Foreign Keys* e transações ACID estritas para garantir que um documento nunca fique em estado inconsistente ou órfão.

### 3. PostgreSQL

- **Vantagens**:
  - **Suporte Nativo a `SELECT FOR UPDATE SKIP LOCKED`**: Permite que múltiplos revisores acessem a fila de revisão simultaneamente sem colisão, sem esperas bloqueantes e sem risco de dois operadores pegarem o mesmo documento para revisar (requisito crucial para o fato *g*).
  - **Tipos de Dados Híbridos (Relacional + JSONB)**: Permite manter a rigidez relacional e chaves estrangeiras nos metadados de controle, combinada com a flexibilidade de colunas `JSONB` para os `extracted_fields` gerados pela IA.
  - **Índices Avançados**: Suporte a índices parciais e índices únicos (como no hash SHA-256), fundamentais para a deduplicação de processamento O(1).
  - **Compatibilidade com Ecossistemas de Nuvem**: Padrão de mercado suportado por AWS RDS, Supabase, Neon e GCP Cloud SQL.

---

## Decisão

Adotar o **PostgreSQL** (versão 15+) como banco de dados principal da aplicação, orquestrado através do **Prisma ORM**.

---

## Consequências

### Benefícios:
- **Concorrência Segura**: Operações de revisão com `SELECT FOR UPDATE SKIP LOCKED` garantem isolamento transacional estrito entre revisores simultâneos.
- **Deduplicação Confiável**: Índices únicos no campo `sha256_hash` garantem integridade atômica mesmo em condições de corrida de uploads simultâneos.
- **Rastreabilidade e Integridade**: Chaves estrangeiras e cascades preservam o histórico completo de processamento e auditoria.
- **Flexibilidade JSONB**: Permite armazenar campos extraídos dinâmicos por tipo de documento sem necessidade de migrações contínuas de schema.

### Custos & Trade-offs:
- Exige serviço de banco de dados rodando (gerenciado via Docker Compose em desenvolvimento e testes locais).
- Necessidade de pool de conexões adequado para suportar picos de carga dos workers.
