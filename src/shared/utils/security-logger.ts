/**
 * @fileoverview Logger de eventos de segurança e auditoria (OWASP API10).
 *
 * Registra eventos críticos de segurança garantindo que NENHUM dado sensível
 * (senhas, tokens, PII completa) seja gravado em logs.
 *
 * @module shared/utils/security-logger
 */

import logger from './logger';

export type SecurityEventType =
  | 'AUTH_SUCCESS'
  | 'AUTH_FAILURE'
  | 'ACCESS_DENIED'
  | 'DOCUMENT_UPLOADED'
  | 'DOCUMENT_ACCESSED'
  | 'DOCUMENT_REVIEWED'
  | 'FILE_REJECTED'
  | 'RATE_LIMIT_EXCEEDED';

export interface SecurityEventData {
  event: SecurityEventType;
  userId?: string;
  tenantId?: string;
  ip?: string;
  resourceId?: string;
  action?: string;
  reason?: string;
}

export function logSecurityEvent(data: SecurityEventData): void {
  logger.info({
    msg: `[SECURITY AUDIT] ${data.event}`,
    securityAudit: true,
    ...data,
    timestamp: new Date().toISOString(),
  });
}
