# Arquitetura do Sistema

## Visão Geral

O DOC Intelligence é um serviço responsável por receber documentos digitais, identificar seu tipo, extrair informações relevantes, detectar duplicidades e encaminhar documentos com baixa confiança para revisão humana.

O sistema foi projetado para suportar processamento assíncrono, substituição futura do provedor de IA e crescimento gradual do volume de documentos processados.

---

# Objetivos Arquiteturais

## Funcionais

* Receber imagens e PDFs.
* Detectar documentos duplicados.
* Classificar documentos automaticamente.
* Extrair dados estruturados.
* Disponibilizar resultados para consulta.
* Encaminhar documentos para revisão humana quando necessário.

## Não Funcionais

* Escalabilidade.
* Baixo acoplamento.
* Auditabilidade.
* Resiliência a falhas externas.
* Evolução independente dos componentes.

---

# Arquitetura de Alto Nível

```text
Frontend
    │
    ▼
API REST
    │
    ├── PostgreSQL
    │
    ├── Storage
    │
    └── Queue
            │
            ▼
      AI Worker
            │
            ▼
      AI Provider
```

---

# Componentes

## Frontend

Responsável por:

* Upload múltiplo de documentos.
* Consulta de status.
* Revisão humana.
* Monitoramento do processamento.

Não possui regras de negócio críticas.

---

## API

Responsável por:

* Receber uploads.
* Validar arquivos.
* Gerar hash.
* Persistir documentos.
* Disponibilizar endpoints.

A API não realiza processamento de IA.

---

## Queue

Responsável por desacoplar upload e processamento.

Benefícios:

* Não bloqueia requisições.
* Permite retries.
* Permite escalabilidade horizontal.

---

## AI Worker

Responsável por:

* Classificação documental.
* Extração de dados.
* Geração de confiança.
* Sugestão de nome padronizado.

---

## Banco de Dados

Responsável por:

* Persistência.
* Histórico.
* Auditoria.
* Revisão humana.

---

# Fluxo de Processamento

1. Upload do documento.
2. Geração de hash SHA-256.
3. Verificação de duplicidade.
4. Persistência.
5. Enfileiramento.
6. Processamento IA.
7. Classificação.
8. Extração.
9. Avaliação da confiança.
10. Aprovação ou revisão humana.

---

# Estratégia de Duplicidade

Cada documento recebe um hash SHA-256.

Documentos com hash idêntico são considerados duplicados.

Benefícios:

* Processamento único.
* Economia de custo de IA.
* Idempotência.

---

# Estratégia de Revisão Humana

Documentos com confiança inferior a 80% serão direcionados para fila de revisão.

O supervisor poderá:

* Corrigir campos.
* Aprovar resultado.
* Solicitar reprocessamento.

---

# Estratégia de Escalabilidade

O processamento de IA é desacoplado da API.

Em cenários de aumento de volume:

* Novos workers podem ser adicionados.
* A API permanece estável.
* O banco permanece como fonte única da verdade.

---

# Segurança

* HTTPS obrigatório.
* Dados pessoais protegidos.
* Controle de acesso por perfil.
* Logs de auditoria.
* Nenhum dado sensível exposto em logs.

---

# Evolução Futura

* OCR especializado.
* Múltiplos provedores de IA.
* Versionamento de prompts.
* Dashboard operacional.
* Métricas e observabilidade.
