import {
  hasReservedPromotionCodePrefix,
  RESERVED_PROMOTION_CODE_PREFIXES,
} from '@virtality/shared/utils'
import { z } from 'zod/v4'
import { optionalWholeNumberField } from './optional-whole-number'

/**
 * Create Promotion Code: every field is optional. A blank code lets Stripe
 * generate one; the expiry is a `datetime-local` value in the future.
 */
export const createPromotionCodeFormSchema = (now: () => number = Date.now) =>
  z.object({
    code: z
      .string()
      .trim()
      .refine((code) => !hasReservedPromotionCodePrefix(code), {
        error: `Codes can't start with ${RESERVED_PROMOTION_CODE_PREFIXES.join(' or ')}`,
      })
      .transform((code) => (code === '' ? null : code)),
    expiresAt: z
      .string()
      .trim()
      .refine((text) => text === '' || Number.isFinite(Date.parse(text)), {
        error: 'Enter a valid date and time',
      })
      .refine((text) => text === '' || Date.parse(text) > now(), {
        error: 'Pick a time in the future',
      })
      .transform((text) =>
        text === '' ? null : Math.floor(Date.parse(text) / 1000),
      ),
    maxRedemptions: optionalWholeNumberField('Enter a whole number above 0'),
  })

export type CreatePromotionCodeFormValues = z.input<
  ReturnType<typeof createPromotionCodeFormSchema>
>

export const CREATE_PROMOTION_CODE_DEFAULTS: CreatePromotionCodeFormValues = {
  code: '',
  expiresAt: '',
  maxRedemptions: '',
}

/** In-app notify: one Console user. */
export const notifyPromotionCodeFormSchema = z.object({
  userId: z.string().min(1, { error: 'Pick a Console user' }),
})
