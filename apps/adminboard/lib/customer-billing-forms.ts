import { billingActionFormSchema } from '@/lib/billing-action-form'
import {
  EXTENSION_DIRECTIONS,
  EXTENSION_DURATION_UNITS,
} from '@/lib/entitlement-extension'
import { SUPPORTED_DEFAULT_PLAN_PRICE_IDS } from '@virtality/shared/utils'
import { z } from 'zod/v4'

/** Customer billing actions that take more than a reason. */

export const cancelSubscriptionFormSchema = billingActionFormSchema.extend({
  mode: z.enum(['immediate', 'period_end']),
})

export const changePaidPlanFormSchema = billingActionFormSchema.extend({
  targetPriceId: z.enum(SUPPORTED_DEFAULT_PLAN_PRICE_IDS),
})

export const assignPlanVariantFormSchema = billingActionFormSchema.extend({
  variantName: z.string().trim().min(1, { error: 'Pick a variant' }),
})

export const setAccessGateTrialFormSchema = billingActionFormSchema.extend({
  direction: z.enum(EXTENSION_DIRECTIONS),
  amount: z
    .string()
    .trim()
    .refine((value) => /^[1-9]\d*$/.test(value), {
      error: 'Enter a whole number above 0',
    })
    .transform(Number),
  unit: z.enum(EXTENSION_DURATION_UNITS),
})
