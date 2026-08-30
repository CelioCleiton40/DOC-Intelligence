# ADR-010 — Defesa em Profundidade no Upload: Magic Bytes e Abstração de Scanner Anti-Malware

## Status
Aprovado

## Contexto
O sistema recebe arquivos não validados de fontes externas (WhatsApp, e-mail, fotos de celular — fato b do enunciado). Confiar apenas no `Content-Type` declarado pelo remetente ou na extensão do arquivo é insuficiente contra executáveis renomeados (`.exe` renomeado para `.jpg`) ou arquivos com código malicioso embutido.

## Decisão
Implementar um pipeline de defesa em profundidade no upload:
1. **Validação de Nomes e Extensões**: Sanitização estrita e checagem de extensões permitidas.
2. **Validação de Assinatura Binária (Magic Bytes)**:
   - `JPEG`: `FF D8 FF`
   - `PNG`: `89 50 4E 47 0D 0A 1A 0A`
   - `PDF`: `25 50 44 46` (`%PDF`)
   - `WebP`: `RIFF` (offset 0..4) e `WEBP` (offset 8..12)
   - Arquivos cujo cabeçalho binário real diverge do MIME declarado são imediatamente rejeitados com `422 INVALID_FILE`.
3. **Abstração de Varredura Anti-Malware (`FileScanner`)**:
   - Interface `FileScanner` para desacoplamento arquitetural.
   - `NoopFileScanner` para ambiente local e testes unitários.
   - **Fail-Fast no Startup**: O servidor recusa inicializar em `NODE_ENV=production` caso `FILE_SCANNER=noop`, exigindo um engine real (ex: ClamAV).

## Consequências
- Bloqueia arquivos binários maliciosos ou disfarçados antes do armazenamento ou processamento por IA.
- Mantém o domínio agnóstico ao fornecedor de antivírus.
