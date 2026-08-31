# 00 — Problema e Escopo do Produto

## 1. Contexto de Negócio

Em escritórios de advocacia contenciosa e consultiva, a triagem e o processamento de documentos iniciais representam um dos maiores gargalos operacionais:

1. **Volume e Heterogeneidade**: Diariamente chegam centenas de arquivos (comprovantes de residência, procurações, contratos de honorários, RGs e CNHs) via WhatsApp, e-mail e uploads diretos de fotos de celulares.
2. **Qualidade e Variabilidade**: Arquivos chegam sem padronização de nomenclatura, frequentemente corrompidos, com rotação inadequada, iluminação deficiente ou extensões incorretas.
3. **Custo do Erro Jurídico**: Um documento classificado erroneamente ou com dados extraídos incorretamente pode causar a perda de prazos processuais fatais ou nulidade de petições.
4. **Sigilo Profissional e LGPD**: Documentos de clientes contêm dados pessoais sensíveis (PII) protegidos pela Lei Geral de Proteção de Dados (Lei nº 13.709/2018) e pelo Estatuto da Advocacia e da OAB (Lei nº 8.906/1994, Art. 7º, XIX).

---

## 2. O Desafio Técnico

Automatizar o fluxo de classificação e extração através de Inteligência Artificial exige lidar com restrições e características intrínsecas:

- **Latência de Inferência (5 a 40 segundos)**: A API síncrona não pode bloquear a experiência do usuário aguardando a resposta de Large Language Models ou modelos de visão.
- **Picos de Demanda (ex: 800 documentos simultâneos)**: O sistema deve amortecer a carga através de filas assíncronas sem sobrecarregar memória ou atingir rate limits de provedores de IA.
- **Custo Operacional e Deduplicação**: Documentos reenviados pelo mesmo cliente ou por engano não devem gerar chamadas redundantes e custosas à IA.
- **Confiabilidade Não-Determinística da IA**: O modelo pode retornar scores baixos de confiança, exigindo uma esteira de revisão humana colaborativa sem concorrência predatória entre revisores.

---

## 3. Escopo da Entrega: Trilha A (Back-end)

A presente implementação foca estritamente na **Trilha A — Back-end**, entregando uma **fatia vertical completa, robusta e honesta**:

```
[Upload / Ingestão]
       ↓
[Validação & Magic Bytes]
       ↓
[Deduplicação SHA-256]
       ↓
[Persistência Relacional (PostgreSQL)]
       ↓
[Fila & Worker Assíncrono (BullMQ/Redis)]
       ↓
[Classificação & Extração (Provider Pattern: Stub / NVIDIA / OpenAI)]
       ↓
[Auditoria de Decisão & Threshold Versionado]
       ↓
[Fila de Revisão Concorrente (SKIP LOCKED)]
       ↓
[Consulta & API REST com Métricas]
```

### O que está no escopo da fatia:
- Pipeline completo de ingestão via Multipart Form.
- Validação profunda com Magic Bytes e scanner anti-malware plugável.
- Deduplicação inteligente de processamento via hash SHA-256.
- Fila resiliente com retry, backoff exponencial e Dead Letter Queue.
- Arquitetura desacoplada de IA via Provider Pattern (Stub determinístico e NVIDIA NIM/OpenAI).
- Threshold de confiança configurável e versionado por tipo de documento.
- Persistência estruturada com PostgreSQL e Prisma ORM.
- Concorrência de revisão protegida por `SELECT FOR UPDATE SKIP LOCKED`.
- Segurança por design (JWT, RBAC, Anti-BOLA, Rate Limiting, Redação de PII em logs).

### O que NÃO está no escopo (ver `docs/SCOPE.md`):
- Interface de usuário SPA/Web App complexa (Trilha A dispensou UI).
- Integração direta com WhatsApp Business API ou ingestão de webhooks de e-mail.
- Armazenamento em nuvem S3/GCS distribuído (mantido em adapter local isolado).
- Sistema de autenticação SSO corporativo / Identity Provider externo.
