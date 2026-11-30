import { TRIAL_REDEEM_CODE_MODES } from '@virtality/shared/utils'
import { z } from 'zod/v4'
import { optionalWholeNumberField } from './optional-whole-number'

/** The variant select's "no variant" option. */
export const NO_VARIANT_VALUE = '__none__'

/**
 * Create Access Code. Trial days apply to Trial codes only; blank keeps
 * the default length. The output is the create call's input.
 */
export const createTrialRedeemCodeFormSchema = z
  .object({
    mode: z.enum(TRIAL_REDEEM_CODE_MODES),
    trialDays: optionalWholeNumberField('Enter a whole number of days above 0'),
    variantName: z.string(),
    note: z.string().trim(),
  })
  .transform(({ mode, trialDays, variantName, note }) => ({
    mode,
    ...(mode === 'trial_grant' && trialDays !== null ? { trialDays } : {}),
    ...(note !== '' ? { note } : {}),
    ...(variantName !== NO_VARIANT_VALUE ? { variantName } : {}),
  }))

export type CreateTrialRedeemCodeFormValues = z.input<
  typeof createTrialRedeemCodeFormSchema
>

export const CREATE_TRIAL_REDEEM_CODE_DEFAULTS: CreateTrialRedeemCodeFormValues =
  {
    mode: 'trial_grant',
    trialDays: '',
    variantName: NO_VARIANT_VALUE,
    note: '',
  }
