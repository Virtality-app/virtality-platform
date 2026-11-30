import { DEFAULT_RENEW_TRIGGER_DAYS_BEFORE } from '@virtality/shared/types'
import { z } from 'zod/v4'

/** A Renew Trigger: how many days before the Entitlement Clock ends, and on/off. */
export const renewTriggerFormSchema = z.object({
  daysBefore: z
    .string()
    .trim()
    .regex(/^[1-9]\d*$/, { error: 'Enter a whole number of days above 0' })
    .transform(Number),
  active: z.boolean(),
})

export type RenewTriggerFormValues = z.input<typeof renewTriggerFormSchema>

export const NEW_RENEW_TRIGGER: RenewTriggerFormValues = {
  daysBefore: String(DEFAULT_RENEW_TRIGGER_DAYS_BEFORE[0]),
  active: true,
}
