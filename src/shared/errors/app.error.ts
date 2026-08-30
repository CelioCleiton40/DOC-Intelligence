/**
 * Hierarquia de erros tipados da aplicação.
 *
 * Permite que handlers da API capturem erros e retornem respostas HTTP
 * adequadas sem vazar stack traces ou dados internos.
 */

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

/** Documento com hash idêntico já existe. */
export class DuplicateDocumentError extends AppError {
  public readonly originalDocumentId: string;

  constructor(originalDocumentId: string) {
    super('Documento duplicado — hash SHA-256 já existe no sistema', 409, 'DUPLICATE_DOCUMENT');
    this.name = 'DuplicateDocumentError';
    this.originalDocumentId = originalDocumentId;
    Object.setPrototypeOf(this, DuplicateDocumentError.prototype);
  }
}

/** Recurso não encontrado. */
export class NotFoundError extends AppError {
  constructor(resource: string, id: string) {
    super(`${resource} não encontrado: ${id}`, 404, 'NOT_FOUND');
    this.name = 'NotFoundError';
    Object.setPrototypeOf(this, NotFoundError.prototype);
  }
}

/** Arquivo inválido (tipo, tamanho, etc.). */
export class InvalidFileError extends AppError {
  constructor(reason: string) {
    super(`Arquivo inválido: ${reason}`, 422, 'INVALID_FILE');
    this.name = 'InvalidFileError';
    Object.setPrototypeOf(this, InvalidFileError.prototype);
  }
}

/** Transição de status inválida. */
export class InvalidStatusTransitionError extends AppError {
  constructor(from: string, to: string) {
    super(`Transição de status inválida: ${from} → ${to}`, 409, 'INVALID_STATUS_TRANSITION');
    this.name = 'InvalidStatusTransitionError';
    Object.setPrototypeOf(this, InvalidStatusTransitionError.prototype);
  }
}

/** Documento não está disponível para revisão (já travado por outro revisor). */
export class ReviewConflictError extends AppError {
  constructor(documentId: string) {
    super(
      `Documento ${documentId} já está em revisão por outro usuário`,
      409,
      'REVIEW_CONFLICT'
    );
    this.name = 'ReviewConflictError';
    Object.setPrototypeOf(this, ReviewConflictError.prototype);
  }
}

/** Erro de autenticação. */
export class UnauthorizedError extends AppError {
  constructor(message = 'Não autorizado') {
    super(message, 401, 'UNAUTHORIZED');
    this.name = 'UnauthorizedError';
    Object.setPrototypeOf(this, UnauthorizedError.prototype);
  }
}

/** Erro de autorização / permissão insuficiente (RBAC). */
export class ForbiddenError extends AppError {
  constructor(message = 'Acesso negado: privilégios insuficientes') {
    super(message, 403, 'FORBIDDEN');
    this.name = 'ForbiddenError';
    Object.setPrototypeOf(this, ForbiddenError.prototype);
  }
}

/** Arquivo rejeitado pelo scanner de malware. */
export class MalwareDetectedError extends AppError {
  constructor(details = 'Ameaça detectada no arquivo') {
    super(`Arquivo rejeitado por segurança: ${details}`, 422, 'MALWARE_DETECTED');
    this.name = 'MalwareDetectedError';
    Object.setPrototypeOf(this, MalwareDetectedError.prototype);
  }
}

