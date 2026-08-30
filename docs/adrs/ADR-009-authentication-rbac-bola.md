# ADR-009 — Autenticação JWT, Controle de Acesso Baseado em Papéis (RBAC) e Prevenção de BOLA/IDOR

## Status
Aprovado

## Contexto
O DOC Intelligence é consumido por múltiplos canais e perfis (atendentes, revisores humanos, sistemas internos e administradores). A ausência de autenticação ou a confiança em parâmetros enviados pelo cliente (ex: `reviewerId` ou IDs arbitrários de documentos) expõe o sistema a riscos graves do OWASP API Security Top 10:
- **API1:2023 (BOLA — Broken Object Level Authorization)**: Um usuário poderia acessar documentos de outro usuário alterando o UUID na URL (`GET /documents/:id`).
- **API2:2023 (Broken Authentication)**: Falta de validação centralizada e robusta de tokens de acesso.
- **API5:2023 (Broken Function Level Authorization)**: Atendentes acessando rotas de revisão humana ou monitoramento.

## Decisão
1. **Autenticação via JWT**:
   - Cabeçalho padrão `Authorization: Bearer <token>`.
   - Payload minimalista sem PII: `{ sub: string, role: "ATTENDANT" | "REVIEWER" | "ADMIN", tenantId: string }`.
   - Tempo de vida curto (`exp: 15m`), assinado com `iss: "doc-intelligence"` e `aud: "doc-intelligence-internal"`.
2. **Autorização Baseada em Papéis (RBAC)**:
   - `ATTENDANT`: Upload (`POST /documents/upload`) e consulta de seus próprios documentos.
   - `REVIEWER`: Acesso à fila de revisão (`GET /review/queue`) e submissão de correções (`PATCH /review/:id`). O `reviewerId` é derivado **obrigatoriamente do `sub` do token**.
   - `ADMIN`: Acesso global e métricas de monitoramento (`GET /monitoring/queue-health`).
3. **Anti-BOLA diretamente no Banco de Dados**:
   - `Document` possui `tenantId` e `createdById` indexados.
   - Consultas de usuários com perfil `ATTENDANT` filtram obrigatoriamente por `tenantId` e `createdById: user.sub`.
   - Recursos não pertencentes ao usuário retornam estritamente **`404 Not Found`**, impedindo a enumeração e confirmação de existência do documento.

## Consequências
- Elimina race conditions de spoofing de identidade no módulo de revisão.
- Garante isolamento estrito de dados entre usuários e organizações (multi-tenant ready).
- Proteção testada por suite adversarial dedicada em `src/security/__tests__/bola.documents.test.ts`.
