/**
 * @fileoverview Testes para a hierarquia de erros tipados da aplicação.
 *
 * Garante que cada classe de erro tem o código HTTP, o código de máquina
 * e o nome corretos. Erros tipados são a base da resposta consistente da API.
 */

import { describe, it, expect } from 'vitest';
import {
  AppError,
  DuplicateDocumentError,
  NotFoundError,
  InvalidFileError,
  InvalidStatusTransitionError,
  ReviewConflictError,
  UnauthorizedError,
} from '../app.error';

describe('Hierarquia de erros tipados', () => {
  describe('AppError (base)', () => {
    it('usa statusCode 500 e code INTERNAL_ERROR por padrão', () => {
      const err = new AppError('algo deu errado');
      expect(err.statusCode).toBe(500);
      expect(err.code).toBe('INTERNAL_ERROR');
    });

    it('aceita statusCode e code customizados', () => {
      const err = new AppError('customizado', 400, 'MY_CODE');
      expect(err.statusCode).toBe(400);
      expect(err.code).toBe('MY_CODE');
    });

    it('instância de Error', () => {
      expect(new AppError('x')).toBeInstanceOf(Error);
    });
  });

  describe('DuplicateDocumentError', () => {
    it('retorna 409 DUPLICATE_DOCUMENT', () => {
      const err = new DuplicateDocumentError('original-id');
      expect(err.statusCode).toBe(409);
      expect(err.code).toBe('DUPLICATE_DOCUMENT');
    });

    it('expõe originalDocumentId', () => {
      const err = new DuplicateDocumentError('abc-123');
      expect(err.originalDocumentId).toBe('abc-123');
    });
  });

  describe('NotFoundError', () => {
    it('retorna 404 NOT_FOUND', () => {
      const err = new NotFoundError('Documento', 'id-xyz');
      expect(err.statusCode).toBe(404);
      expect(err.code).toBe('NOT_FOUND');
    });

    it('inclui resource e id na mensagem', () => {
      const err = new NotFoundError('Documento', 'id-xyz');
      expect(err.message).toContain('Documento');
      expect(err.message).toContain('id-xyz');
    });
  });

  describe('InvalidFileError', () => {
    it('retorna 422 INVALID_FILE', () => {
      const err = new InvalidFileError('MIME não permitido');
      expect(err.statusCode).toBe(422);
      expect(err.code).toBe('INVALID_FILE');
    });
  });

  describe('InvalidStatusTransitionError', () => {
    it('retorna 409 INVALID_STATUS_TRANSITION com de/para na mensagem', () => {
      const err = new InvalidStatusTransitionError('APPROVED', 'APPROVED');
      expect(err.statusCode).toBe(409);
      expect(err.code).toBe('INVALID_STATUS_TRANSITION');
      expect(err.message).toContain('APPROVED');
    });
  });

  describe('ReviewConflictError', () => {
    it('retorna 409 REVIEW_CONFLICT', () => {
      const err = new ReviewConflictError('doc-id');
      expect(err.statusCode).toBe(409);
      expect(err.code).toBe('REVIEW_CONFLICT');
    });
  });

  describe('UnauthorizedError', () => {
    it('retorna 401 UNAUTHORIZED', () => {
      const err = new UnauthorizedError();
      expect(err.statusCode).toBe(401);
      expect(err.code).toBe('UNAUTHORIZED');
    });
  });
});
