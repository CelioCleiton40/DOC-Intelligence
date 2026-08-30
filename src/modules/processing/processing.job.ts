import prisma from '../../infra/database/client';
import { storageAdapter } from '../../infra/storage/local-storage.adapter';
import { aiProvider } from '../ai/ai.factory';
import logger from '../../shared/utils/logger';
import type { DocumentJobPayload } from '../../infra/queue/queue';
import type { FailureReason } from '@prisma/client';
import thresholds from '../../config/thresholds.json';

type ThresholdsConfig = typeof thresholds;

/**
 * Retorna o threshold de confiança para um tipo de documento.
 * Lê de thresholds.json — versionado no git (ADR-007).
 */
function getThresholdForType(documentType: string): number {
  const byType = thresholds.byDocumentType as Record<string, number>;
  return byType[documentType] ?? thresholds.default;
}

/**
 * Executa o processamento de um documento:
 * 1. Atualiza status para PROCESSING
 * 2. Lê arquivo do storage
 * 3. Chama o provider de IA
 * 4. Avalia confiança vs. threshold
 * 5. Grava resultado em processing_results
 * 6. Atualiza status do documento (APPROVED ou UNDER_REVIEW)
 * 7. Registra a tentativa em processing_attempts
 *
 * Em caso de falha irrecuperável (job esgotou tentativas no BullMQ),
 * o documento vai para UNDER_REVIEW com failure_reason = AI_UNAVAILABLE.
 */
export async function processDocumentJob(payload: DocumentJobPayload): Promise<void> {
  const { documentId, storagePath, mimeType, attemptNumber } = payload;
  const startTime = Date.now();

  logger.info({
    msg: 'Iniciando processamento',
    documentId,
    attemptNumber,
    provider: aiProvider.providerName,
  });

  // 1. Atualizar status para PROCESSING
  await prisma.document.update({
    where: { id: documentId },
    data: { status: 'PROCESSING' },
  });

  let durationMs = 0;
  let success = false;
  let errorMessage: string | undefined;

  try {
    // 2. Ler arquivo
    const fileBuffer = await storageAdapter.read(storagePath);

    // 3. Chamar provider de IA
    const analysisResult = await aiProvider.analyzeDocument(fileBuffer, mimeType);
    durationMs = Date.now() - startTime;

    // 4. Avaliar confiança
    const threshold = getThresholdForType(analysisResult.documentType);
    const approved = analysisResult.confidenceScore >= threshold;
    const newStatus = approved ? 'APPROVED' : 'UNDER_REVIEW';
    const failureReason: FailureReason | null = approved ? null : 'LOW_CONFIDENCE';

    // 5. Gravar resultado
    await prisma.processingResult.upsert({
      where: { documentId },
      create: {
        documentId,
        documentType: analysisResult.documentType,
        extractedFields: analysisResult.extractedFields,
        suggestedFilename: analysisResult.suggestedFilename,
        confidenceScore: analysisResult.confidenceScore,
        confidenceThresholdUsed: threshold,
        failureReason,
        aiProvider: aiProvider.providerName,
        aiModelVersion: aiProvider.modelVersion,
        promptVersion: aiProvider.promptVersion,
      },
      update: {
        documentType: analysisResult.documentType,
        extractedFields: analysisResult.extractedFields,
        suggestedFilename: analysisResult.suggestedFilename,
        confidenceScore: analysisResult.confidenceScore,
        confidenceThresholdUsed: threshold,
        failureReason,
        aiProvider: aiProvider.providerName,
        aiModelVersion: aiProvider.modelVersion,
        promptVersion: aiProvider.promptVersion,
      },
    });

    // 6. Atualizar status do documento
    await prisma.document.update({
      where: { id: documentId },
      data: { status: newStatus },
    });

    success = true;

    logger.info({
      msg: 'Processamento concluído',
      documentId,
      status: newStatus,
      documentType: analysisResult.documentType,
      confidenceScore: analysisResult.confidenceScore,
      threshold,
      durationMs,
    });
  } catch (error) {
    durationMs = Date.now() - startTime;
    errorMessage = error instanceof Error ? error.message : String(error);

    logger.error({
      msg: 'Falha no processamento',
      documentId,
      attemptNumber,
      durationMs,
      error: errorMessage,
    });

    // Re-lança para o BullMQ gerenciar o retry
    throw error;
  } finally {
    // 7. Registrar tentativa (sempre, independente do resultado)
    try {
      await prisma.processingAttempt.create({
        data: {
          documentId,
          attemptNumber,
          status: success ? 'SUCCESS' : 'FAILED',
          errorMessage,
          durationMs,
        },
      });
    } catch (auditError) {
      // Falha na auditoria não deve bloquear o fluxo principal
      logger.error({
        msg: 'Falha ao registrar tentativa de processamento',
        documentId,
        error: auditError instanceof Error ? auditError.message : String(auditError),
      });
    }
  }
}

/**
 * Chamado pelo BullMQ quando o job esgota todas as tentativas.
 * Marca o documento como UNDER_REVIEW com failure_reason = AI_UNAVAILABLE.
 *
 * Distingue claramente o caso de "IA indisponível" de "IA respondeu com
 * baixa confiança" — informação útil para quem revisa a fila.
 */
export async function handleJobFailedAllAttempts(
  documentId: string,
  lastError: string
): Promise<void> {
  logger.warn({
    msg: 'Documento esgotou tentativas de processamento — encaminhando para revisão',
    documentId,
    failureReason: 'AI_UNAVAILABLE',
    lastError,
  });

  await prisma.$transaction([
    prisma.processingResult.upsert({
      where: { documentId },
      create: {
        documentId,
        failureReason: 'AI_UNAVAILABLE',
        aiProvider: aiProvider.providerName,
        aiModelVersion: aiProvider.modelVersion,
        promptVersion: aiProvider.promptVersion,
      },
      update: {
        failureReason: 'AI_UNAVAILABLE',
      },
    }),
    prisma.document.update({
      where: { id: documentId },
      data: { status: 'UNDER_REVIEW' },
    }),
  ]);
}
