import { describe, it, expect, vi, beforeEach } from 'vitest';
import { OpenAICompatibleAIProvider } from '../ai.openai-compatible.provider';

describe('OpenAICompatibleAIProvider', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('deve inicializar com configurações padrão e de ambiente', () => {
    const provider = new OpenAICompatibleAIProvider({
      apiKey: 'test-key',
      baseURL: 'https://api.openai.com/v1',
      model: 'gpt-4o',
      promptVersion: 'v2.0',
    });

    expect(provider.providerName).toBe('openai-compatible');
    expect(provider.modelVersion).toBe('gpt-4o');
    expect(provider.promptVersion).toBe('v2.0');
  });

  it('deve identificar provider como nvidia quando baseURL contiver nvidia', () => {
    const provider = new OpenAICompatibleAIProvider({
      apiKey: 'test-key',
      baseURL: 'https://integrate.api.nvidia.com/v1',
    });

    expect(provider.providerName).toBe('nvidia');
  });

  it('deve lançar erro se API Key não estiver configurada', async () => {
    const provider = new OpenAICompatibleAIProvider({ apiKey: '' });
    const buffer = Buffer.from('conteudo de teste');

    await expect(provider.analyzeDocument(buffer, 'application/pdf')).rejects.toThrow(
      /API Key não configurada/
    );
  });

  it('deve formatar requisição e fazer parse de resposta válida da IA', async () => {
    const mockAIResponse = {
      choices: [
        {
          message: {
            content: JSON.stringify({
              documentType: 'RG',
              confidenceScore: 0.95,
              suggestedFilename: 'rg_maria_silva.pdf',
              extractedFields: {
                nome: 'Maria da Silva',
                cpf: '123.456.789-00',
                numero_rg: 'MG-12.345.678',
              },
            }),
          },
        },
      ],
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockAIResponse,
    }) as unknown as typeof fetch;

    const provider = new OpenAICompatibleAIProvider({
      apiKey: 'test-key',
      baseURL: 'https://integrate.api.nvidia.com/v1',
      model: 'meta/llama-3.1-70b-instruct',
    });

    const buffer = Buffer.from('Nome: Maria da Silva RG: 123456');
    const result = await provider.analyzeDocument(buffer, 'application/pdf');

    expect(result.documentType).toBe('RG');
    expect(result.confidenceScore).toBe(0.95);
    expect(result.suggestedFilename).toBe('rg_maria_silva.pdf');
    expect(result.extractedFields.nome).toBe('Maria da Silva');
  });

  it('deve extrair texto direto para arquivos text/plain ou csv', async () => {
    const mockAIResponse = {
      choices: [
        {
          message: {
            content: JSON.stringify({
              documentType: 'CONTRATO_HONORARIOS',
              confidenceScore: 0.88,
              suggestedFilename: 'contrato_honorarios.pdf',
              extractedFields: { contratante: 'Empresa X' },
            }),
          },
        },
      ],
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockAIResponse,
    }) as unknown as typeof fetch;

    const provider = new OpenAICompatibleAIProvider({ apiKey: 'test-key' });
    const buffer = Buffer.from('Contrato de prestação de serviços advocatícios');
    const result = await provider.analyzeDocument(buffer, 'text/plain');

    expect(result.documentType).toBe('CONTRATO_HONORARIOS');
    expect(result.confidenceScore).toBe(0.88);
  });

  it('deve sanitizar tipo inválido para OUTROS e extrair JSON mesmo dentro de blocos markdown', async () => {
    const mockAIResponse = {
      choices: [
        {
          message: {
            content: 'Aqui está a resposta:\n```json\n{"documentType": "TIPO_INVENTADO", "confidenceScore": 0.4, "suggestedFilename": "doc.pdf", "extractedFields": {}}\n```\nObrigado!',
          },
        },
      ],
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockAIResponse,
    }) as unknown as typeof fetch;

    const provider = new OpenAICompatibleAIProvider({ apiKey: 'test-key' });
    const buffer = Buffer.from('qualquer coisa');
    const result = await provider.analyzeDocument(buffer, 'application/pdf');

    expect(result.documentType).toBe('OUTROS');
    expect(result.confidenceScore).toBe(0.4);
  });

  it('deve extrair JSON embutido com chaves quando o modelo não usa blocos de código', async () => {
    const mockAIResponse = {
      choices: [
        {
          message: {
            content: 'Resposta do modelo: {"documentType": "CNH", "confidenceScore": 0.92, "suggestedFilename": "cnh_pedro.pdf", "extractedFields": {"nome": "Pedro"}} Tenha um bom dia.',
          },
        },
      ],
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockAIResponse,
    }) as unknown as typeof fetch;

    const provider = new OpenAICompatibleAIProvider({ apiKey: 'test-key' });
    const buffer = Buffer.from('CNH do Pedro');
    const result = await provider.analyzeDocument(buffer, 'application/pdf');

    expect(result.documentType).toBe('CNH');
    expect(result.confidenceScore).toBe(0.92);
  });

  it('deve acionar fallback para OUTROS se a resposta for texto puro inválido', async () => {
    const mockAIResponse = {
      choices: [
        {
          message: {
            content: 'Desculpe, não consegui identificar nada estruturado neste arquivo.',
          },
        },
      ],
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockAIResponse,
    }) as unknown as typeof fetch;

    const provider = new OpenAICompatibleAIProvider({ apiKey: 'test-key' });
    const buffer = Buffer.from('arquivo ilegível');
    const result = await provider.analyzeDocument(buffer, 'application/pdf');

    expect(result.documentType).toBe('OUTROS');
    expect(result.confidenceScore).toBe(0.5);
    expect(result.suggestedFilename).toBe('documento_outros.pdf');
  });

  it('deve adotar score padrão 0.85 quando a IA não retorna confidenceScore numérico', async () => {
    const mockAIResponse = {
      choices: [
        {
          message: {
            content: JSON.stringify({
              documentType: 'PROCURACAO',
              suggestedFilename: 'procuracao.pdf',
              extractedFields: { outorgante: 'Cliente' },
            }),
          },
        },
      ],
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockAIResponse,
    }) as unknown as typeof fetch;

    const provider = new OpenAICompatibleAIProvider({ apiKey: 'test-key' });
    const buffer = Buffer.from('conteudo');
    const result = await provider.analyzeDocument(buffer, 'application/pdf');

    expect(result.documentType).toBe('PROCURACAO');
    expect(result.confidenceScore).toBe(0.85);
  });


  it('deve lançar erro quando a resposta HTTP for de erro (ex: 500 ou 401)', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      text: async () => 'Unauthorized: Invalid API Key',
    }) as unknown as typeof fetch;

    const provider = new OpenAICompatibleAIProvider({ apiKey: 'chave-invalida' });
    const buffer = Buffer.from('documento');

    await expect(provider.analyzeDocument(buffer, 'application/pdf')).rejects.toThrow(
      /Erro na API de IA \(401\)/
    );
  });
});
