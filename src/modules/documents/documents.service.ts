/**
 * @fileoverview Ponto de entrada público do módulo de documentos.
 *
 * Este arquivo é uma façade que re-exporta as funções de negócio dos
 * sub-serviços. O controller e outros módulos importam sempre daqui —
 * a divisão interna em `upload.service.ts` e `query.service.ts` é
 * um detalhe de implementação.
 *
 * @module documents/documents.service
 */

export { processUploadBatch } from './upload.service';
export type { UploadedFile } from './upload.service';
export { getDocumentById, listDocuments } from './query.service';
