/**
 * @fileoverview Serviço de threshold de confiança por tipo de documento.
 *
 * Lê a configuração de `src/config/thresholds.json` (versionado no git).
 * Cada resultado de processamento grava o threshold usado para rastreabilidade
 * futura — ver ADR-007.
 *
 * @module processing/threshold.service
 */

import thresholds from '../../config/thresholds.json';
import type { DocumentType } from '../../shared/types';

/** Estrutura do arquivo de configuração de thresholds. */
type ThresholdConfig = {
  default: number;
  byDocumentType: Record<string, number>;
};

const config = thresholds as ThresholdConfig;

/**
 * Retorna o threshold de confiança configurado para um tipo de documento.
 *
 * Se o tipo não tiver configuração específica em `thresholds.json`,
 * retorna o valor padrão (`default`).
 *
 * @param documentType - Tipo do documento identificado pelo provider de IA
 * @returns Threshold entre 0.0 e 1.0
 *
 * @example
 * getThresholdForType('RG')           // 0.80
 * getThresholdForType('CONTRACHEQUE') // 0.75
 * getThresholdForType('DESCONHECIDO') // 0.80 (default)
 */
export function getThresholdForType(documentType: DocumentType | string): number {
  return config.byDocumentType[documentType] ?? config.default;
}

/**
 * Avalia se um score de confiança atinge o threshold para o tipo informado.
 *
 * @param score - Score de confiança retornado pelo provider (0.0–1.0)
 * @param documentType - Tipo do documento para buscar o threshold correto
 * @returns Objeto com decisão e threshold usado
 */
export function evaluateConfidence(
  score: number,
  documentType: DocumentType | string
): { approved: boolean; threshold: number } {
  const threshold = getThresholdForType(documentType);
  return { approved: score >= threshold, threshold };
}
