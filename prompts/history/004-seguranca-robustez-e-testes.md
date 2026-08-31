# 004 — Prompt de Segurança, Blindagem Adversarial e Documentação

**Data**: 2026-08-30 / 2026-08-31  
**Autor**: Desenvolvedor Líder  
**Destinatário**: Agente Antigravity (Claude Sonnet 4.6 Thinking)

---

## Texto Integral do Prompt Enviado:

```text
Vamos reforçar a camada de segurança e os testes adversariais da API:

1. Adicione middleware Anti-BOLA garantindo que atendentes só consigam consultar seus próprios uploads.
2. Configure RBAC restrito protegendo a fila de revisão (`/review/queue`) para apenas as roles REVIEWER e ADMIN.
3. Configure Rate Limiting no Fastify para amortecer requisições excessivas e prevenir DoS.
4. Adicione interceptador nos logs Pino para fazer redação ativa de PII (CPF, RG e nomes).
5. Escreva testes adversariais dedicados cobrindo: BOLA, RBAC bypass, Rate Limiting e detecção de magic bytes falsificados.
6. Prepare a documentação completa de arquitetura, ADRs, especificação, uso de IA e carta de fechamento.
```
