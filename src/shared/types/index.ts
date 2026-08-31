/**
 * Tipos compartilhados entre módulos.
 * Evita importações circulares — todos os módulos importam daqui,
 * não uns dos outros.
 */

export type DocumentType =
  | 'RG'
  | 'CNH'
  | 'CPF'
  | 'COMPROVANTE_RESIDENCIA'
  | 'CONTRACHEQUE'
  | 'PROCURACAO'
  | 'CONTRATO_HONORARIOS'
  | 'OUTROS'
  | 'DESCONHECIDO';

export interface ExtractedFields {
  [key: string]: string | undefined;
}

// ─── DTOs de resposta da API ───────────────────────────────────────────────────

export interface DocumentSummaryDTO {
  documentId: string;
  status: string;
  duplicate: boolean;
  originalDocumentId?: string;
}

export interface BatchUploadResponseDTO {
  batchId: string;
  documents: DocumentSummaryDTO[];
}

export interface DocumentDetailDTO {
  id: string;
  originalFilename: string;
  mimeType: string;
  fileSizeBytes: number;
  status: string;
  createdAt: string;
  updatedAt: string;
  processingResult?: ProcessingResultDTO | null;
}

export interface ProcessingResultDTO {
  documentType: string | null;
  extractedFields: ExtractedFields | null;
  suggestedFilename: string | null;
  confidenceScore: number | null;
  confidenceThresholdUsed: number | null;
  failureReason: string | null;
  aiProvider: string;
  aiModelVersion: string;
  promptVersion: string;
  createdAt: string;
}

export interface QueueHealthDTO {
  queueDepth: number;
  oldestItemAgeSeconds: number | null;
  processingRate1h: number;
  workerCount: number;
}

export interface ReviewQueueItemDTO {
  documentId: string;
  originalFilename: string;
  mimeType: string;
  status: string;
  failureReason: string | null;
  confidenceScore: number | null;
  documentType: string | null;
  extractedFields: ExtractedFields | null;
  suggestedFilename: string | null;
  storagePath: string;
  createdAt: string;
}

export interface PaginatedResponseDTO<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
