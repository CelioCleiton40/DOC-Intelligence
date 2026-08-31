# Carta de Fechamento do Projeto — DOC Intelligence

**Candidato / Desenvolvedor**: Celio Cleiton  
**Trilha Escolhida**: Trilha A — Back-end  
**Projeto**: DOC Intelligence (Sistema de Inteligência Documental)  
**Data de Entrega**: 31 de Agosto de 2026  

---

Prezada Banca Avaliadora,

Apresento a entrega do **DOC Intelligence**, uma solução de back-end desenhada para resolver a triagem, classificação, extração e revisão de documentos recebidos por escritórios de advocacia. 

Optou-se deliberadamente por entregar uma **fatia vertical honesta, profunda e completa da Trilha A**, cobrindo desde a ingestão HTTP segura, validação binária profunda por *magic bytes*, deduplicação de processamento via SHA-256, enfileiramento assíncrono com BullMQ/Redis, classificação desacoplada via *Provider Pattern* (com suporte a *Stub* offline e *NVIDIA NIM API* real), avaliação de confiança por threshold versionado, até a concorrência na fila de revisão humana protegida por `SELECT FOR UPDATE SKIP LOCKED` e blindagem contra vulnerabilidades OWASP (Anti-BOLA, RBAC estrito e redação de PII nos logs).

Abaixo, respondo com total transparência técnica às quatro perguntas exigidas pelo enunciado do desafio:

---

### 1. O que ficou de fora e por quê?

Três blocos principais foram mantidos fora do escopo desta fatia vertical:

1. **Interface Gráfica (UI / Web App)**: A Trilha A tem foco estrito em engenharia de back-end e contratos de API. Toda a interação foi formalizada e disponibilizada através de documentação interativa Swagger/OpenAPI e schemas Zod.
2. **Receptores Diretos de Webhooks (WhatsApp / E-mail)**: Integrar diretamente APIs da Meta/Twilio ou servidores IMAP exigiria credenciais de terceiros e infraestrutura externa desnecessária para a avaliação do core. A API expõe o endpoint `POST /documents/upload` que atuará como destino para qualquer microsserviço receptor de webhooks na Fase 2.
3. **Storage Distribuído em Nuvem (AWS S3 / GCS)**: Foi implementado o `LocalStorageAdapter` isolado sob a interface `StorageAdapter`. Isso permite que qualquer avaliador execute o projeto localmente via Docker sem custo ou dependência de buckets em nuvem. A migração para S3 exige apenas a criação de uma classe adicional que implemente o contrato já existente.

---

### 2. O que quebra primeiro multiplicando o volume por 10?

Se multiplicarmos o volume atual por 10 (passando de 800 para **8.000 documentos diários** ou centenas de requisições por segundo):

1. **Gargalo no Storage Local de Binários (I/O de Disco)**:
   - *O que quebra*: O armazenamento de arquivos no sistema de arquivos local (`LocalStorageAdapter`) sofrerá com saturação de IOPS, esgotamento de inodes e impossibilidade de escala horizontal de múltiplos pods de workers em máquinas diferentes.
   - *Como corrigir*: Migrar imediatamente para armazenamento de objetos distribuído (ex: **AWS S3 / Cloudflare R2** com URLs pré-assinadas para upload direto do cliente, aliviando o tráfego binário do servidor Fastify).
2. **Rate Limits do Provedor de IA**:
   - *O que quebra*: Provedores de IA impõem limites rígidos de TPM (*Tokens Per Minute*) e RPM (*Requests Per Minute*). 8.000 documentos causariam erros `429 Too Many Requests` constantes.
   - *Como corrigir*: O BullMQ já possui controle de concorrência e retries, mas seria necessário adicionar um *Rate Limiter Token Bucket* centralizado no worker e implementar múltiplos provedores de IA em *Round-Robin* ou *Fallback Pool* (ex: alternando entre NVIDIA NIM, OpenAI e modelos open-source locais via vLLM).

---

### 3. Qual decisão técnica eu menos defenderia hoje?

**A dependência de processamento de imagem/PDF delegada integralmente ao modelo generativo/LLM sem uma etapa prévia de OCR local.**

Hoje, o sistema envia o buffer/texto extraído diretamente para a IA (`AIProvider`). Embora isso simplifique a infraestrutura para documentos textuais e PDFs bem formados, documentos com caligrafia ilegível ou fotos de celular com baixa resolução podem onerar excessivamente o custo em tokens de modelos multimodais de visão ou gerar alucinações.

*Como eu refatoraria*: Introduziria uma etapa intermediária no worker antes do `AIProvider`: um extrator híbrido (combinando **pdf-parse** e **Tesseract.js / AWS Textract**) para extrair e normalizar o texto primeiro. O LLM receberia apenas o texto normalizado e metadados, acionando o modelo de visão multimodal mais caro apenas se a densidade de texto do OCR ficasse abaixo de 30%.

---

### 4. Quanto tempo levou o desenvolvimento da solução?

- **Tempo Total**: Aproximadamente **14 horas líquidas de engenharia**, distribuídas em:
  - *2 horas*: Análise minuciosa do enunciado, identificação dos 7 fatos ocultos e escrita da especificação conceitual.
  - *2 horas*: Discussão, crítica das falhas do plano v1 gerado pela IA e aprovação do plano v2 (correções de locking, threshold, sigilo OAB e schema).
  - *6 horas*: Implementação da fatia vertical (Fastify, Prisma, BullMQ, Redis, Provider Pattern, Deduplicação SHA-256 e Review Concorrente).
  - *2 horas*: Implementação da suíte de 150 testes automatizados (unitários, integração e testes adversariais de segurança OWASP/Anti-BOLA).
  - *2 horas*: Elaboração dos 11 ADRs aprofundados, especificação formal da arquitetura (`docs/00` a `docs/10`), registro do uso de IA e carta de fechamento.

---

Agradeço a oportunidade e permaneço à disposição para aprofundar qualquer decisão arquitetural na etapa de entrevista técnica.

Atenciosamente,  
**Celio Cleiton**
