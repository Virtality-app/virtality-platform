import { z } from 'zod/v4'

/**
 * The two fields every customer billing action asks for: a reason for the
 * audit trail and a tick confirming the consequences. Extend it with the
 * action's own fields.
 */
export const billingActionFormSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, { error: 'Write a reason of at least 3 characters' }),
  confirmed: z
    .boolean()
    .refine((value) => value, { error: 'Tick the box to confirm' }),
})

export type BillingActionFormValues = z.input<typeof billingActionFormSchema>

export const BILLING_ACTION_DEFAULTS: BillingActionFormValues = {
  reason: '',
  confirmed: false,
}
