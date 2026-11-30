import { z } from 'zod/v4'

/** One email address, trimmed before it is checked. */
export const emailAddressField = z
  .string()
  .trim()
  .min(1, { error: 'Enter an email address' })
  .pipe(z.email({ error: 'Enter a valid email address' }))

/** A single recipient: test sends and System Email sends. */
export const emailRecipientFormSchema = z.object({ email: emailAddressField })

export type EmailRecipientFormValues = z.input<typeof emailRecipientFormSchema>

export const EMAIL_RECIPIENT_DEFAULTS: EmailRecipientFormValues = { email: '' }

/** An Opt-out an admin records on a recipient's request. */
export const emailOptOutFormSchema = z.object({
  email: emailAddressField,
  scope: z.string().min(1, { error: 'Pick a scope' }),
  note: z
    .string()
    .trim()
    .transform((note) => (note === '' ? null : note)),
})

export type EmailOptOutFormValues = z.input<typeof emailOptOutFormSchema>

export const EMAIL_OPT_OUT_DEFAULTS: EmailOptOutFormValues = {
  email: '',
  scope: 'all',
  note: '',
}
