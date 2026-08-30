import { defineConfig } from 'vitest/config';

/**
 * Configuração do Vitest para o DOC Intelligence.
 *
 * - globals: true — permite usar `describe`, `it`, `expect` sem importar
 * - environment: node — padrão para back-end
 * - coverage: relatório de cobertura em text e json-summary
 * - include: apenas arquivos *.test.ts dentro de src
 */
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary'],
      include: ['src/**/*.ts'],
      exclude: [
        'src/**/*.test.ts',
        'src/**/__tests__/**',
        'src/server.ts',         // bootstrap — não testável unitariamente
        'src/infra/database/client.ts', // singleton de conexão
      ],
    },
  },
});
