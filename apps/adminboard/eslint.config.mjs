import nextConfig from '@virtality/eslint-config/next'

// Raw Tailwind palette classes such as text-red-500 or bg-zinc-100. Colour
// comes from the tokens in DESIGN.md (app/globals.css) instead.
const RAW_PALETTE =
  '-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(50|[1-9]00|950)(?![0-9])'
const RAW_PALETTE_MESSAGE =
  'Use a colour token from DESIGN.md (for example text-muted-foreground, bg-muted, text-destructive, text-warning) instead of a raw Tailwind palette class.'

const config = [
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
  {
    files: ['**/*.ts', '**/*.tsx'],
    ignores: [
      // Draws a post the way the website shows it: a light page in the
      // website's slate palette, whatever the Adminboard theme.
      'components/blog/blog-body-preview.tsx',
    ],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: `Literal[value=/${RAW_PALETTE}/]`,
          message: RAW_PALETTE_MESSAGE,
        },
        {
          selector: `TemplateElement[value.raw=/${RAW_PALETTE}/]`,
          message: RAW_PALETTE_MESSAGE,
        },
      ],
    },
  },
]

export default config
