# ADR-004 — Deduplicação por Hash SHA-256

## Status

Aceito (com limitação conhecida registrada)

## Contexto

O mesmo documento costuma chegar mais de uma vez (fato c do enunciado). O sistema precisa detectar duplicatas para evitar processamento e custo de IA desnecessários.

## Decisão

Calcular o hash SHA-256 do conteúdo binário do arquivo no momento do upload. Documentos com hash idêntico ao de um documento já existente são marcados como `DUPLICATE` e não são processados novamente.

## Consequências

### O que é detectado

Reenvio do arquivo exatamente idêntico — mesmo bytes, mesmo hash. Cobre o caso em que o sistema de atendimento reenvia o mesmo arquivo por precaução.

### Limitação conhecida (registrada, não escondida)

O caso descrito no enunciado como "o cliente reenvia por insegurança" geralmente significa uma **nova foto do mesmo papel físico** — câmera de celular em outro ângulo, outra iluminação. Esses dois arquivos produzem hashes distintos e **não são detectados como duplicatas pelo hash SHA-256**.

Esta limitação não é resolvida no MVP.

**Por que ficou para depois:**

Detecção de duplicatas perceptuais (perceptual hash, pHash, dHash) ou por similaridade de conteúdo extraído requer:

- Para imagens: processamento de visão adicional antes da fila de IA
- Para campos extraídos: comparação semântica após processamento (mesmos dados, documentos diferentes)

Ambas as abordagens adicionam latência, complexidade e custo. No MVP, o benefício não justifica o custo dado o volume atual.

**Mitigação parcial no MVP:**

O revisor humano pode usar a ação `MARKED_DUPLICATE` na fila de revisão quando identificar manualmente que dois documentos se referem ao mesmo papel. O histórico de revisões registra essa decisão.

**Caminho futuro:**

Implementar pHash na etapa de upload para documentos de imagem, ou comparar campos extraídos por tipo de documento após processamento (ex: dois RGs com mesmo número → duplicata).
