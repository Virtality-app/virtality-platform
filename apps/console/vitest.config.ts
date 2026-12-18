import path from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
      '@virtality/ui': path.resolve(__dirname, '../../packages/ui/src'),
      '@virtality/shared/translations': path.resolve(
        __dirname,
        '../../packages/shared/src/translations/index.ts',
      ),
      '@virtality/shared/utils': path.resolve(
        __dirname,
        '../../packages/shared/src/utils/index.ts',
      ),
      '@virtality/shared/types': path.resolve(
        __dirname,
        '../../packages/shared/src/types/index.ts',
      ),
    },
  },
  test: {
    environment: 'node',
    include: [
      'lib/**/*.test.ts',
      'i18n/**/*.test.ts',
      'i18n/**/*.test.tsx',
      'app/**/*.test.tsx',
      'components/**/*.test.tsx',
      'hooks/**/*.test.tsx',
      'components/**/*.test.tsx',
    ],
    environmentMatchGlobs: [['**/*.test.tsx', 'jsdom']],
    setupFiles: ['./vitest.setup.ts'],
  },
})
