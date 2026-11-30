import {
  HIGHLIGHT_CARD_BODY_MAX_LENGTH,
  HIGHLIGHT_CARD_TITLE_MAX_LENGTH,
} from '@virtality/shared/types'
import { z } from 'zod/v4'
import { DEFAULT_HIGHLIGHT_CARD_ICON_NAME } from './highlight-cards'
import { resolveLucideIconComponent } from './lucide-icons'

/** A Highlight Card: title, body and a Lucide icon name. */
export const highlightCardFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { error: 'Enter a title' })
    .max(HIGHLIGHT_CARD_TITLE_MAX_LENGTH, {
      error: `Keep the title to ${HIGHLIGHT_CARD_TITLE_MAX_LENGTH} characters`,
    }),
  body: z
    .string()
    .trim()
    .min(1, { error: 'Enter the body copy' })
    .max(HIGHLIGHT_CARD_BODY_MAX_LENGTH, {
      error: `Keep the body to ${HIGHLIGHT_CARD_BODY_MAX_LENGTH} characters`,
    }),
  iconName: z
    .string()
    .trim()
    .refine((name) => resolveLucideIconComponent(name) !== null, {
      error: 'Pick an icon from the list',
    }),
})

export type HighlightCardFormValues = z.input<typeof highlightCardFormSchema>

export const EMPTY_HIGHLIGHT_CARD: HighlightCardFormValues = {
  title: '',
  body: '',
  iconName: DEFAULT_HIGHLIGHT_CARD_ICON_NAME,
}
