/**
 * @fileoverview Handler principal do job de processamento de documentos.
 *
 * Orquestra o fluxo de processamento assíncrono:
 * 1. Atualiza status do documento para PROCESSING
 * 2. Lê o arquivo do storage
 * 3. Chama o provider de IA
 * 4. Avalia o score de confiança contra o threshold configurado
 * 5. Persiste o resultado com todos os metadados de rastreabilidade
 * 6. Atualiza o status do documento (APPROVED ou UNDER_REVIEW)
 * 7. Registra a tentativa para auditoria
 *
 * @module processing/processing.job
 */

import prisma from '../../infra/database/client';
import { storageAdapter } from '../../infra/storage/local-storage.adapter';
import { aiProvider } from '../ai/ai.factory';
import { evaluateConfidence } from './threshold.service';
import { recordAttempt, markAsAIUnavailable } from './audit.service';
import logger from '../../shared/utils/logger';
import type { DocumentJobPayload } from '../../infra/queue/queue';
import type { FailureReason } from '@prisma/client';

/**
 * Executa o processamento completo de um documento.
 *
 * Esta função é chamada pelo worker BullMQ para cada job da fila.
 * Em caso de erro, relança a exceção para que o BullMQ gerencie o retry.
 *
 * @param payload - Dados do job: documentId, storagePath, mimeType, attemptNumber
 * @throws Relança qualquer erro do provider de IA para retry pelo BullMQ
 */
export async function processDocumentJob(payload: DocumentJobPayload): Promise<void> {
  const { documentId, storagePath, mimeType, attemptNumber } = payload;
  const startTime = Date.now();

  logger.info({ msg: 'Iniciando processamento', documentId, attemptNumber });

  await prisma.document.update({
    where: { id: documentId },
    data: { status: 'PROCESSING' },
  });

  let success = false;
  let errorMessage: string | undefined;

  try {
    const fileBuffer = await storageAdapter.read(storagePath);
    const result = await aiProvider.analyzeDocument(fileBuffer, mimeType);
    const { approved, threshold } = evaluateConfidence(result.confidenceScore, result.documentType);

    const newStatus = approved ? 'APPROVED' : 'UNDER_REVIEW';
    const failureReason: FailureReason | null = approved ? null : 'LOW_CONFIDENCE';

    await saveProcessingResult({ documentId, result, threshold, failureReason });
    await prisma.document.update({ where: { id: documentId }, data: { status: newStatus } });

    success = true;
    logger.info({ msg: 'Processamento concluído', documentId, status: newStatus });
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : String(error);
    logger.error({ msg: 'Falha no processamento', documentId, error: errorMessage });
    throw error; // BullMQ gerencia o retry
  } finally {
    await recordAttempt({
      documentId,
      attemptNumber,
      success,
      durationMs: Date.now() - startTime,
      errorMessage,
    });
  }
}

/**
 * Persiste o resultado do processamento de IA com metadados completos
 * para rastreabilidade (provider, modelo, prompt, threshold).
 *
 * Usa `upsert` para suportar reprocessamento sem duplicar registros.
 */
async function saveProcessingResult(params: {
  documentId: string;
  result: Awaited<ReturnType<typeof aiProvider.analyzeDocument>>;
  threshold: number;
  failureReason: FailureReason | null;
}): Promise<void> {
  const { documentId, result, threshold, failureReason } = params;

  await prisma.processingResult.upsert({
    where: { documentId },
    create: {
      documentId,
      documentType: result.documentType,
      extractedFields: result.extractedFields,
      suggestedFilename: result.suggestedFilename,
      confidenceScore: result.confidenceScore,
      confidenceThresholdUsed: threshold,
      failureReason,
      aiProvider: aiProvider.providerName,
      aiModelVersion: aiProvider.modelVersion,
      promptVersion: aiProvider.promptVersion,
    },
    update: {
      documentType: result.documentType,
      extractedFields: result.extractedFields,
      suggestedFilename: result.suggestedFilename,
      confidenceScore: result.confidenceScore,
      confidenceThresholdUsed: threshold,
      failureReason,
      aiProvider: aiProvider.providerName,
      aiModelVersion: aiProvider.modelVersion,
      promptVersion: aiProvider.promptVersion,
    },
  });
}

/**
 * Re-exporta `markAsAIUnavailable` para uso no worker ao esgotar tentativas.
 * O worker chama esta função no evento `failed` quando `isLastAttempt === true`.
 */
export { markAsAIUnavailable as handleJobFailedAllAttempts };
