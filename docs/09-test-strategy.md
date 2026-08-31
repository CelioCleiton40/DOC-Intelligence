# 09 — Estratégia e Pirâmide de Testes

O DOC Intelligence adota uma estratégia de qualidade rigorosa para assegurar que a fatia vertical seja estável, resiliente a falhas e segura contra ataques comuns em APIs.

---

## 1. Pirâmide de Testes

```
        / \
       /   \        Testes End-to-End / Integração Fastify (17 testes)
      /  ▲  \       - Rotas da API, Middlewares, OpenAPI, Upload real
     /───────\
    /    ▲    \     Testes de Segurança e Adversariais (22 testes)
   /           \    - Anti-BOLA, RBAC estrito, Rate Limiting, Magic Bytes
  /─────────────\
 /       ▲       \  Testes Unitários de Serviços e Domínio (110+ testes)
/─────────────────\ - Hash, Threshold, Deduplicação, Queues, Providers
```

---

## 2. Categorias de Testes Implementadas

### 2.1. Testes Unitários de Domínio e Regras de Negócio
- `threshold.service.test.ts`: Valida tolerâncias, limiares por tipo de documento e fallbacks.
- `hash.test.ts`: Testa cálculo e consistência de integridade SHA-256.
- `file-validator.test.ts`: Testa rejeição de arquivos corrompidos, extensões inválidas e estouro de tamanho.
- `ai.stub.provider.test.ts` & `ai.openai-compatible.provider.test.ts`: Testa conformidade dos provedores com a interface `AIProvider`.

### 2.2. Testes de Integração de Serviços e Concorrência
- `upload.service.test.ts`: Testa upload com e sem deduplicação de processamento.
- `processing.job.test.ts`: Testa consumo da fila, envio para IA e transição de status.
- `review.service.test.ts` & `review.repository.test.ts`: Testa fluxo de revisão e locking pessimista com `SKIP LOCKED`.
- `query.service.test.ts`: Testa paginação, filtros e projeções seguras de DTOs.

### 2.3. Testes de Segurança e Proteção Adversarial (OWASP API Top 10)
- `bola.documents.test.ts`: Testa violação de autorização em nível de objeto (um atendente tentando acessar documento de outro).
- `rbac.routes.test.ts`: Testa se atendentes são bloqueados ao tentar acessar a fila de revisores (`403 FORBIDDEN`).
- `rate-limit.test.ts`: Testa proteção contra esgotamento de recursos com limitação de taxa (`429 TOO_MANY_REQUESTS`).
- `magic-bytes.test.ts`: Testa detecção de arquivos executáveis mascarados com extensão `.pdf`.

---

## 3. Execução dos Testes

Para executar toda a suíte de testes:
```bash
npm test
```

Para executar com relatório de cobertura de código:
```bash
npm run test:coverage
```
*(Atualmente com 24 arquivos de teste e mais de 150 asserções passando com 100% de sucesso).*
