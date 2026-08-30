# ADR-001 — Escolha do Banco de Dados

## Status

Aceito

## Contexto

O sistema necessita armazenar:

* Metadados dos documentos.
* Resultados extraídos.
* Revisões humanas.
* Histórico de processamento.

## Opções Consideradas

### SQLite

Vantagens:

* Simples.
* Sem dependências.

Desvantagens:

* Limitações para crescimento.

### MongoDB

Vantagens:

* Flexível.

Desvantagens:

* Menor controle relacional.

### PostgreSQL

Vantagens:

* Confiável.
* Maduro.
* Excelente suporte JSON.
* Compatível com Supabase.

## Decisão

Utilizar PostgreSQL.

## Consequências

Benefícios:

* Consistência.
* Escalabilidade.
* Facilidade de evolução.

Custos:

* Maior complexidade operacional.
