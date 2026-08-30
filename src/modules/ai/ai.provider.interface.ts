import type { DocumentType, ExtractedFields } from '../../shared/types';

/**
 * Contrato do provider de IA.
 *
 * Todos os providers (stub, OpenAI, Gemini, Claude) implementam esta interface.
 * A troca de provider não altera nenhum outro módulo — ver ADR-003.
 *
 * O campo `promptVersion` permite rastrear qual versão do prompt foi usada
 * em cada resultado, necessário para auditoria quando os prompts mudam
 * (fato f do enunciado).
 */
export interface AIProvider {
  /** Nome identificador do provider para gravação em `processing_results`. */
  readonly providerName: string;

  /** Versão do modelo em uso. */
  readonly modelVersion: string;

  /** Versão do prompt atualmente carregado. */
  readonly promptVersion: string;

  /**
   * Classifica e extrai campos de um documento.
   *
   * @param fileBuffer - Conteúdo binário do arquivo
   * @param mimeType - MIME type do arquivo
   * @returns Resultado da análise com score de confiança
   * @throws Error quando o provider não responde (após tentativas do BullMQ)
   */
  analyzeDocument(fileBuffer: Buffer, mimeType: string): Promise<AIAnalysisResult>;
}

export interface AIAnalysisResult {
  documentType: DocumentType;
  extractedFields: ExtractedFields;
  suggestedFilename: string;
  /**
   * Score de confiança: 0.0 (nenhuma confiança) a 1.0 (confiança máxima).
   * O threshold de aprovação automática é configurado separadamente — ADR-007.
   */
  confidenceScore: number;
}
