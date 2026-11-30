import { z } from 'zod/v4'
import { missingPlaceholders } from './translation-rows'

const describeMissing = (names: string[]) =>
  `Missing ${names.map((name) => `{{${name}}}`).join(', ')}`

/**
 * English must keep the repo default's placeholders; Greek, when written,
 * must keep the English ones. Blank Greek means "not translated yet".
 */
export const translationEditFormSchema = (defaultEnglish: string) =>
  z
    .object({ english: z.string(), greek: z.string() })
    .superRefine(({ english, greek }, context) => {
      if (english.trim() === '') {
        context.addIssue({
          code: 'custom',
          path: ['english'],
          message: 'Enter the English text',
        })
      } else {
        const missing = missingPlaceholders(defaultEnglish, english)
        if (missing.length > 0) {
          context.addIssue({
            code: 'custom',
            path: ['english'],
            message: describeMissing(missing),
          })
        }
      }

      if (greek.trim() !== '') {
        const missing = missingPlaceholders(english, greek)
        if (missing.length > 0) {
          context.addIssue({
            code: 'custom',
            path: ['greek'],
            message: describeMissing(missing),
          })
        }
      }
    })

export type TranslationEditFormValues = { english: string; greek: string }
