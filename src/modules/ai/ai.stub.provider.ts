import type { AIProvider, AIAnalysisResult } from './ai.provider.interface';
import type { DocumentType, ExtractedFields } from '../../shared/types';

/**
 * Dublê de IA para o MVP.
 *
 * Simula o comportamento real de um provider multimodal:
 * - Classifica o documento com base no nome do arquivo (heurística simples)
 * - Extrai campos fictícios plausíveis por tipo
 * - Gera score de confiança com variação para cobrir ambos os caminhos
 *   (APPROVED e UNDER_REVIEW) nos testes
 * - Simula latência realista (5–40s do fato a do enunciado)
 *
 * PARA SUBSTITUIR: implemente AIProvider e registre no ai.factory.ts.
 * Nenhum outro arquivo precisa mudar.
 */
export class StubAIProvider implements AIProvider {
  readonly providerName = 'stub';
  readonly modelVersion = process.env.AI_MODEL_VERSION ?? 'stub-v1.0';
  readonly promptVersion = process.env.PROMPT_VERSION ?? 'v1.0';

  async analyzeDocument(
    _fileBuffer: Buffer,
    mimeType: string,
    _filename?: string
  ): Promise<AIAnalysisResult> {
    // Simula a latência do provider real (fato a): entre 1s e 4s no stub
    const latencyMs = 1000 + Math.random() * 3000;
    await this.sleep(latencyMs);

    // Determina tipo com pseudo-aleatoriedade controlada
    const documentType = this.pickDocumentType();
    const extractedFields = this.buildExtractedFields(documentType);
    const suggestedFilename = this.buildSuggestedFilename(documentType, extractedFields);

    // Gera score com distribuição que cobre os dois caminhos:
    // ~70% dos casos aprovam automaticamente (>= 0.80), ~30% vão para revisão
    const confidenceScore = this.generateConfidenceScore();

    return {
      documentType,
      extractedFields,
      suggestedFilename,
      confidenceScore,
    };
  }

  private pickDocumentType(): DocumentType {
    const types: DocumentType[] = [
      'RG',
      'CNH',
      'CPF',
      'COMPROVANTE_RESIDENCIA',
      'CONTRACHEQUE',
    ];
    return types[Math.floor(Math.random() * types.length)];
  }

  private buildExtractedFields(documentType: DocumentType): ExtractedFields {
    const fieldsByType: Record<DocumentType, ExtractedFields> = {
      RG: {
        nome: 'João da Silva Santos',
        rg: '1.234.567',
        orgao_emissor: 'SSP/RN',
        data_nascimento: '1985-04-12',
        filiacao_mae: 'Maria da Silva',
        filiacao_pai: 'José Santos',
      },
      CNH: {
        nome: 'Maria Oliveira Costa',
        cnh: '00123456789',
        categoria: 'AB',
        validade: '2028-09-30',
        data_nascimento: '1990-07-22',
      },
      CPF: {
        nome: 'Pedro Alves Ferreira',
        cpf: '123.456.789-00',
        data_nascimento: '1978-11-05',
      },
      COMPROVANTE_RESIDENCIA: {
        nome: 'Ana Paula Rodrigues',
        endereco: 'Rua das Flores, 123, Centro',
        cidade: 'Mossoró',
        estado: 'RN',
        cep: '59600-000',
        concessionaria: 'COSERN',
        mes_referencia: '2026-07',
      },
      CONTRACHEQUE: {
        nome: 'Carlos Eduardo Lima',
        cpf: '987.654.321-00',
        empresa: 'Escritório Lamarck & Associados',
        mes_referencia: '2026-08',
        salario_bruto: 'R$ 4.500,00',
        salario_liquido: 'R$ 3.712,40',
      },
      PROCURACAO: {
        outorgante: 'Mariana Silva',
        outorgado: 'Dr. Lamarck Advogado',
        poderes: 'Ad Judicia et Extra',
        data_emissao: '2026-08-01',
      },
      CONTRATO_HONORARIOS: {
        contratante: 'Mariana Silva',
        contratado: 'Escritório Lamarck & Associados',
        valor_honorarios: 'R$ 5.000,00',
      },
      OUTROS: {},
      DESCONHECIDO: {},
    };
    return fieldsByType[documentType] ?? {};
  }

  private buildSuggestedFilename(
    documentType: DocumentType,
    fields: ExtractedFields
  ): string {
    const today = new Date().toISOString().slice(0, 10);
    const namePart = fields.nome
      ? fields.nome
          .split(' ')
          .slice(0, 2)
          .join('_')
          .replace(/[^a-zA-Z0-9_]/g, '')
          .toUpperCase()
      : 'DESCONHECIDO';
    return `${documentType}_${namePart}_${today}`;
  }

  private generateConfidenceScore(): number {
    // 70% de chance de score alto (aprovação automática)
    // 30% de chance de score baixo (revisão humana)
    const roll = Math.random();
    if (roll < 0.70) {
      // Score entre 0.80 e 0.99
      return 0.80 + Math.random() * 0.19;
    } else {
      // Score entre 0.40 e 0.79
      return 0.40 + Math.random() * 0.39;
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
