/**
 * @fileoverview Testes unitários para o serviço de threshold de confiança.
 *
 * Verifica que o threshold correto é selecionado por tipo de documento
 * e que a avaliação de aprovação/revisão funciona conforme o ADR-007.
 *
 * Todos os módulos que dependem de banco de dados estão mockados —
 * este teste não precisa de PostgreSQL ou Redis para rodar.
 */

import { describe, it, expect } from 'vitest';
import { getThresholdForType, evaluateConfidence } from '../threshold.service';

describe('getThresholdForType', () => {
  it('retorna o threshold específico para RG (0.80)', () => {
    expect(getThresholdForType('RG')).toBe(0.80);
  });

  it('retorna threshold menor para CONTRACHEQUE (0.75 — mais difícil de ler)', () => {
    expect(getThresholdForType('CONTRACHEQUE')).toBe(0.75);
  });

  it('retorna threshold menor para COMPROVANTE_RESIDENCIA (0.75)', () => {
    expect(getThresholdForType('COMPROVANTE_RESIDENCIA')).toBe(0.75);
  });

  it('retorna o threshold padrão (0.80) para tipo desconhecido', () => {
    // Tipo não listado em byDocumentType → fallback para default
    expect(getThresholdForType('TIPO_INEXISTENTE')).toBe(0.80);
  });

  it('retorna o threshold padrão para DESCONHECIDO', () => {
    expect(getThresholdForType('DESCONHECIDO')).toBe(0.80);
  });
});

describe('evaluateConfidence', () => {
  it('aprova score exatamente igual ao threshold (>=)', () => {
    const { approved, threshold } = evaluateConfidence(0.80, 'RG');
    expect(approved).toBe(true);
    expect(threshold).toBe(0.80);
  });

  it('aprova score acima do threshold', () => {
    const { approved } = evaluateConfidence(0.95, 'RG');
    expect(approved).toBe(true);
  });

  it('rejeita score abaixo do threshold', () => {
    const { approved } = evaluateConfidence(0.79, 'RG');
    expect(approved).toBe(false);
  });

  it('retorna o threshold usado para rastreabilidade (ADR-007)', () => {
    // O threshold deve ser gravado em confidence_threshold_used para que
    // mudanças futuras no valor não tornem resultados antigos ambíguos.
    const { threshold } = evaluateConfidence(0.60, 'CONTRACHEQUE');
    expect(threshold).toBe(0.75);
  });

  it('CONTRACHEQUE aprova com score 0.76 (threshold 0.75)', () => {
    const { approved } = evaluateConfidence(0.76, 'CONTRACHEQUE');
    expect(approved).toBe(true);
  });

  it('CONTRACHEQUE rejeita com score 0.74 (abaixo de 0.75)', () => {
    const { approved } = evaluateConfidence(0.74, 'CONTRACHEQUE');
    expect(approved).toBe(false);
  });

  it('score zero é sempre rejeitado', () => {
    const { approved } = evaluateConfidence(0, 'RG');
    expect(approved).toBe(false);
  });

  it('score 1.0 é sempre aprovado', () => {
    const { approved } = evaluateConfidence(1.0, 'RG');
    expect(approved).toBe(true);
  });
});
