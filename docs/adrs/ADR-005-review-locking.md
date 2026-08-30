# ADR-005 — Locking Pessimista com SKIP LOCKED para Revisão Humana

## Status

Aceito

## Contexto

Duas pessoas do atendimento podem abrir a fila de conferência ao mesmo tempo (fato g do enunciado). Sem coordenação, as duas veriam os mesmos documentos e trabalhariam sobre os mesmos itens — desperdício de esforço e risco de conflito de edição.

## Opções Consideradas

### Sem controle de concorrência

As duas revisoras veem os mesmos itens. Possível conflito: as duas submetem decisões diferentes sobre o mesmo documento. A última escrita vence, silenciosamente.

Inaceitável para auditoria.

Descartado.

### Locking otimista (versão/timestamp)

O documento tem um campo `version`. Ao submeter, o cliente envia a version que leu. Se a version no banco mudou, rejeita com 409.

Vantagem: sem lock no banco.

Desvantagem: a revisora descobre o conflito só ao tentar submeter, depois de já ter feito o trabalho. Em fila de revisão (onde o trabalho é preencher campos), isso é frustrante.

Descartado para este caso de uso específico.

### Locking pessimista com SELECT FOR UPDATE SKIP LOCKED

A consulta da fila usa `SELECT ... FOR UPDATE SKIP LOCKED`. O PostgreSQL trava as linhas selecionadas e pula automaticamente as linhas já travadas por outra transação.

Resultado: cada revisora recebe um conjunto de documentos exclusivo, sem sobreposição.

Vantagem: coordenação transparente, sem conflitos visíveis.

Desvantagem: o lock é por transação — como HTTP é stateless, o lock é liberado ao fim da requisição `GET /review/queue`. O documento fica "livre" novamente antes da revisora terminar de trabalhar nele.

## Decisão

Utilizar `SELECT ... FOR UPDATE SKIP LOCKED` para distribuir itens da fila de revisão.

## Limitação conhecida

O lock de linha do PostgreSQL cobre apenas a duração da transação da requisição GET. Não existe "sessão de revisão" com TTL no MVP.

Em cenário real de alta carga de revisão simultânea (mais de 2–3 revisoras ativas ao mesmo tempo), duas revisoras poderiam receber o mesmo item em chamadas sucessivas ao `GET /queue`.

**Mitigação no MVP:** O histórico em `review_actions` registra todas as decisões. Se duas revisoras submeterem decisões sobre o mesmo documento, a segunda sobrescreve a primeira, mas ambas ficam registradas na tabela de auditoria.

**Caminho futuro:** Implementar sessão de revisão — ao pegar um item da fila, registrar um lock com TTL no Redis (ex: 10 minutos). O item não aparece para outros revisores enquanto o lock estiver ativo. Lock expirado → item volta à fila automaticamente.
