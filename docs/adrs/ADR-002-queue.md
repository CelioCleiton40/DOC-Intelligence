# ADR-002 — Fila de Processamento: BullMQ + Redis

## Status

Aceito

## Contexto

O processamento de IA é assíncrono por natureza: cada chamada leva entre 5 e 40 segundos (fato a do enunciado), o provider pode não responder, e o volume pode chegar a 800 documentos em uma janela de 2 horas (fato e).

Bloquear a requisição de upload aguardando o processamento inviabilizaria o sistema em qualquer cenário real. A API precisa responder imediatamente ao remetente e delegar o processamento a um componente desacoplado.

## Opções Consideradas

### Processamento síncrono na API

Vantagem: simplicidade.

Desvantagem: requisição bloqueada por 5–40s; timeout para o cliente; sem retry; sem escalabilidade; falha do provider derruba o upload.

Descartado.

### Agenda (cron-like, ex: node-cron + polling)

Vantagem: sem dependência extra de infraestrutura.

Desvantagem: polling é ineficiente; sem gestão de falhas/retry nativa; sem visibilidade de status; difícil escalar horizontalmente.

Descartado.

### BullMQ + Redis

Vantagem:

- Gestão de retry com backoff configurável (exponencial por padrão)
- Concorrência configurável por worker
- Escalabilidade horizontal: múltiplos workers consomem a mesma fila
- Visibilidade: jobs com estados (waiting, active, completed, failed)
- Preservação de jobs falhos para auditoria
- Suporte a delayed jobs, rate limiting e prioridade (uso futuro)

Desvantagem:

- Redis como dependência adicional de infraestrutura

O Redis já é uma dependência comum em stacks Node.js. O custo de adicioná-lo é baixo, e os benefícios são diretamente necessários para os fatos a e e.

## Decisão

Utilizar BullMQ com Redis como broker de fila.

## Consequências

- API responde imediatamente com o `documentId` após o upload
- O worker processa em background com até `PROCESSING_MAX_ATTEMPTS` tentativas
- Após esgotar tentativas, o documento vai para `UNDER_REVIEW` com `failure_reason = AI_UNAVAILABLE`
- Workers podem ser escalados horizontalmente sem alterar a API
- Jobs falhos ficam no Redis por 7 dias para diagnóstico
- Redis é uma dependência adicional de infraestrutura a ser gerenciada
