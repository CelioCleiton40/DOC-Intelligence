import type { AIProvider, AIAnalysisResult } from './ai.provider.interface';
import type { DocumentType, ExtractedFields } from '../../shared/types';
import logger from '../../shared/utils/logger';

export interface OpenAICompatibleConfig {
  apiKey: string;
  baseURL?: string;
  model?: string;
  promptVersion?: string;
}

/**
 * Provider de IA compatível com a API OpenAI (suporta OpenAI, NVIDIA API, Groq, Ollama, vLLM, etc).
 * 
 * Implementa o contrato AIProvider conforme ADR-003, permitindo classificação
 * e extração reais de documentos jurídicos/comuns sem alterar os workers ou a API.
 */
export class OpenAICompatibleAIProvider implements AIProvider {
  readonly providerName: string;
  readonly modelVersion: string;
  readonly promptVersion: string;

  private readonly apiKey: string;
  private readonly baseURL: string;

  constructor(config?: Partial<OpenAICompatibleConfig>) {
    this.apiKey = config?.apiKey || process.env.AI_API_KEY || process.env.NVIDIA_API_KEY || '';
    this.baseURL = (config?.baseURL || process.env.AI_BASE_URL || process.env.NVIDIA_BASE_URL || 'https://integrate.api.nvidia.com/v1').replace(/\/+$/, '');
    this.modelVersion = config?.model || process.env.AI_MODEL || 'meta/llama-3.1-70b-instruct';
    this.promptVersion = config?.promptVersion || 'v1.0.0';
    this.providerName = this.baseURL.includes('nvidia') ? 'nvidia' : 'openai-compatible';
  }

  async analyzeDocument(fileBuffer: Buffer, mimeType: string): Promise<AIAnalysisResult> {
    if (!this.apiKey) {
      throw new Error(`[${this.providerName}] API Key não configurada. Defina AI_API_KEY ou NVIDIA_API_KEY.`);
    }

    const startTime = Date.now();
    logger.info({
      msg: 'Enviando documento para análise via IA',
      provider: this.providerName,
      model: this.modelVersion,
      mimeType,
      sizeBytes: fileBuffer.length,
    });

    // Extrair texto legível ou preview para inferência baseada em texto/metadados
    const textPreview = this.extractTextContent(fileBuffer, mimeType);

    const systemPrompt = `Você é o classificador e extrator documental do sistema DOC Intelligence.
Sua função é analisar documentos recebidos por escritórios de advocacia, classificá-los com precisão e extrair campos estruturados essenciais.

Tipos de documento válidos:
- RG: Registro Geral de identidade brasileira (campos: nome, numero_rg, cpf, orgao_emissor, data_nascimento).
- CNH: Carteira Nacional de Habilitação (campos: nome, cpf, numero_registro, categoria, data_validade).
- COMPROVANTE_RESIDENCIA: Contas de água, luz, gás, telefone, etc (campos: titular, endereco_completo, cep, mes_referencia, valor).
- PROCURACAO: Procuração jurídica ad judicia/extra judicia (campos: outorgante, outorgado, poderes, data_emissao, foro).
- CONTRATO_HONORARIOS: Contrato de prestação de serviços advocatícios (campos: contratante, contratado, valor_honorarios, forma_pagamento, foro).
- OUTROS: Documentos não identificados ou não pertencentes às categorias acima.

Retorne SEMPRE e EXCLUSIVAMENTE um objeto JSON válido (sem tags markdown extras) no seguinte formato:
{
  "documentType": "RG" | "CNH" | "COMPROVANTE_RESIDENCIA" | "PROCURACAO" | "CONTRATO_HONORARIOS" | "OUTROS",
  "confidenceScore": 0.0 a 1.0,
  "suggestedFilename": "tipo_nome_data.pdf",
  "extractedFields": {
    "campo1": "valor",
    "campo2": "valor"
  }
}`;

    const userPrompt = `Documento recebido (MIME: ${mimeType}, Tamanho: ${fileBuffer.length} bytes):
Conteúdo / Amostra de texto:
${textPreview.slice(0, 4000)}

Classifique o documento, calcule o score de confiança (0.0 a 1.0) e extraia os campos encontrados.`;

    try {
      const response = await fetch(`${this.baseURL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.modelVersion,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.1,
          max_tokens: 1000,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Erro na API de IA (${response.status}): ${errorText}`);
      }

      const data = (await response.json()) as {
        choices: Array<{ message: { content: string } }>;
      };

      const rawContent = data.choices?.[0]?.message?.content?.trim() || '{}';
      const parsed = this.parseAIResponse(rawContent);

      const durationMs = Date.now() - startTime;
      logger.info({
        msg: 'Análise de documento concluída pela IA',
        provider: this.providerName,
        durationMs,
        documentType: parsed.documentType,
        confidenceScore: parsed.confidenceScore,
      });

      return parsed;
    } catch (error) {
      logger.error({
        msg: 'Falha na comunicação com provider de IA',
        provider: this.providerName,
        error: (error as Error).message,
      });
      throw error;
    }
  }

  private extractTextContent(fileBuffer: Buffer, mimeType: string): string {
    if (mimeType.includes('text') || mimeType.includes('json') || mimeType.includes('csv')) {
      return fileBuffer.toString('utf-8');
    }
    // Para binários/PDFs simples, extrai strings ASCII/UTF-8 legíveis
    const ascii = fileBuffer.toString('ascii').replace(/[^\x20-\x7E\n\r\t]/g, ' ');
    const cleaned = ascii.replace(/\s+/g, ' ').trim();
    return cleaned.length > 50 ? cleaned : `[Arquivo binário: ${mimeType}, ${fileBuffer.length} bytes]`;
  }

  private parseAIResponse(content: string): AIAnalysisResult {
    let cleaned = content.trim();

    // Extrair bloco JSON se o modelo envolveu em ```json ... ``` ou colocou texto antes/depois
    const codeBlockMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (codeBlockMatch) {
      cleaned = codeBlockMatch[1].trim();
    } else {
      // Se não tem bloco de código mas tem JSON embutido com chaves { ... }
      const jsonObjectMatch = cleaned.match(/(\{[\s\S]*\})/);
      if (jsonObjectMatch) {
        cleaned = jsonObjectMatch[1].trim();
      }
    }

    try {
      const parsed = JSON.parse(cleaned);
      const docType = this.sanitizeDocType(parsed.documentType);
      const confidence = typeof parsed.confidenceScore === 'number'
        ? Math.max(0, Math.min(1, parsed.confidenceScore))
        : 0.85;

      return {
        documentType: docType,
        confidenceScore: confidence,
        suggestedFilename: parsed.suggestedFilename || `${docType.toLowerCase()}_processado.pdf`,
        extractedFields: (parsed.extractedFields && typeof parsed.extractedFields === 'object') ? parsed.extractedFields : {},
      };
    } catch {
      logger.warn({ msg: 'Não foi possível fazer parse do JSON da IA, usando fallback estruturado', rawContent: content });
      return {
        documentType: 'OUTROS',
        confidenceScore: 0.5,
        suggestedFilename: 'documento_outros.pdf',
        extractedFields: { raw_output: content.slice(0, 500) },
      };
    }
  }

  private sanitizeDocType(type: unknown): DocumentType {
    const validTypes: DocumentType[] = [
      'RG',
      'CNH',
      'CPF',
      'COMPROVANTE_RESIDENCIA',
      'CONTRACHEQUE',
      'PROCURACAO',
      'CONTRATO_HONORARIOS',
      'OUTROS',
      'DESCONHECIDO',
    ];
    if (typeof type === 'string' && validTypes.includes(type as DocumentType)) {
      return type as DocumentType;
    }
    return 'OUTROS';
  }
}
