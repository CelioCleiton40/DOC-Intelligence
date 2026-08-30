/**
 * @fileoverview Serviço de auditoria de tentativas de processamento.
 *
 * Registra cada tentativa de processamento em `processing_attempts`,
 * independente do resultado (sucesso ou falha). Esse histórico é
 * essencial para diagnóstico de falhas recorrentes e para rastrear
 * quantas vezes um documento precisou ser processado.
 *
 * @module processing/audit.service
 */

import prisma from '../../infra/database/client';
import logger from '../../shared/utils/logger';

/** Parâmetros para registro de uma tentativa de processamento. */
export interface AttemptRecord {
  documentId: string;
  attemptNumber: number;
  success: boolean;
  durationMs: number;
  errorMessage?: string;
}

/**
 * Registra uma tentativa de processamento no banco de dados.
 *
 * Falhas neste registro são logadas mas não relançadas — a auditoria
 * não deve bloquear o fluxo principal de processamento.
 *
 * @param record - Dados da tentativa a registrar
 */
export async function recordAttempt(record: AttemptRecord): Promise<void> {
  try {
    await prisma.processingAttempt.create({
      data: {
        documentId: record.documentId,
        attemptNumber: record.attemptNumber,
        status: record.success ? 'SUCCESS' : 'FAILED',
        errorMessage: record.errorMessage,
        durationMs: record.durationMs,
      },
    });
  } catch (auditError) {
    // Falha na auditoria não deve propagar — é um efeito colateral,
    // não parte do fluxo de negócio principal.
    logger.error({
      msg: 'Falha ao registrar tentativa de processamento',
      documentId: record.documentId,
      error: auditError instanceof Error ? auditError.message : String(auditError),
    });
  }
}

/**
 * Marca um documento como inacessível por falha irrecuperável do provider
 * e registra `failure_reason = AI_UNAVAILABLE`.
 *
 * Chamado pelo worker quando o job esgota todas as tentativas configuradas
 * em `PROCESSING_MAX_ATTEMPTS`. Distingue o caso de "IA indisponível" de
 * "IA respondeu com baixa confiança" para o revisor humano.
 *
 * @param documentId - ID do documento que esgotou as tentativas
 * @param lastError - Mensagem do último erro para log
 */
export async function markAsAIUnavailable(
  documentId: string,
  lastError: string
): Promise<void> {
  logger.warn({
    msg: 'Documento esgotou tentativas — marcando como AI_UNAVAILABLE',
    documentId,
    lastError,
  });

  // Usa transação para garantir consistência entre os dois updates
  await prisma.$transaction([
    prisma.processingResult.upsert({
      where: { documentId },
      create: {
        documentId,
        failureReason: 'AI_UNAVAILABLE',
        aiProvider: process.env.AI_PROVIDER ?? 'stub',
        aiModelVersion: process.env.AI_MODEL_VERSION ?? 'unknown',
        promptVersion: process.env.PROMPT_VERSION ?? 'unknown',
      },
      update: { failureReason: 'AI_UNAVAILABLE' },
    }),
    prisma.document.update({
      where: { id: documentId },
      data: { status: 'UNDER_REVIEW' },
    }),
  ]);
}
