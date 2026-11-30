import { describe, expect, it } from 'vitest'
import {
  CREATE_TRIAL_REDEEM_CODE_DEFAULTS,
  createTrialRedeemCodeFormSchema,
} from './trial-redeem-code-form'

describe('createTrialRedeemCodeFormSchema', () => {
  it('sends only the mode when everything else is blank', () => {
    expect(
      createTrialRedeemCodeFormSchema.parse(CREATE_TRIAL_REDEEM_CODE_DEFAULTS),
    ).toEqual({ mode: 'trial_grant' })
  })

  it('keeps trial days, note and variant', () => {
    expect(
      createTrialRedeemCodeFormSchema.parse({
        mode: 'trial_grant',
        trialDays: '30',
        variantName: 'clinic',
        note: ' conference ',
      }),
    ).toEqual({
      mode: 'trial_grant',
      trialDays: 30,
      note: 'conference',
      variantName: 'clinic',
    })
  })

  it('drops trial days for a Free code', () => {
    expect(
      createTrialRedeemCodeFormSchema.parse({
        ...CREATE_TRIAL_REDEEM_CODE_DEFAULTS,
        mode: 'free_grant',
        trialDays: '30',
      }),
    ).toEqual({ mode: 'free_grant' })
  })

  it('asks for a whole number of days', () => {
    const result = createTrialRedeemCodeFormSchema.safeParse({
      ...CREATE_TRIAL_REDEEM_CODE_DEFAULTS,
      trialDays: '0',
    })
    expect(result.error?.issues[0]?.message).toBe(
      'Enter a whole number of days above 0',
    )
  })
})
