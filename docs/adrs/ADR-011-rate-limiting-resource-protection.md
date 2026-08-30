# ADR-011 — Rate Limiting e Proteção contra Esgotamento de Recursos (OWASP API4)

## Status
Aprovado

## Contexto
O endpoint de upload (`POST /documents/upload`) consome recursos caros: armazenamento em disco, enfileiramento no Redis, execuções de workers e consumo de cota/custo de IA (fato a e e do enunciado). Sem limitação de taxa, o sistema é vulnerável a exaustão de recursos (OWASP API4:2023).

## Decisão
Implementar rate limiting contextual via `@fastify/rate-limit`:
1. **Chave de Limitação**:
   - Requisições autenticadas: `req.user.sub` (limite por usuário, prevenindo evasão por rotação de IP).
   - Requisições anônimas: `req.ip`.
2. **Políticas por Rota**:
   - `/documents/upload`: 10 requisições/minuto (proteção estrita de recursos).
   - `/review/*`: 60 requisições/minuto.
   - `/documents/*`: 100 requisições/minuto.
   - `/health`: Sem rate limit restritivo para sondas internas de orquestradores.
3. **Respostas Padronizadas**:
   - Retorno com status `429 Too Many Requests` e código de máquina `RATE_LIMIT_EXCEEDED` incluindo o cabeçalho `Retry-After`.

## Consequências
- Protege a fila BullMQ e a cota do provedor de IA contra rajadas maliciosas ou loops de clientes.
- Mantém o serviço responsivo mesmo durante picos operacionais de 800 documentos (fato e).
