import nextConfig from '@virtality/eslint-config/next'

export default [
  ...nextConfig,
  {
    files: ['**/*.ts', '**/*.tsx'],
    ignores: [
      'lib/notify.ts',
      'components/ui/sonner.tsx',
      '**/*.test.ts',
      '**/*.test.tsx',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'sonner',
              message: "Show toasts with notify from '@/lib/notify'.",
            },
          ],
        },
      ],
    },
  },
]
