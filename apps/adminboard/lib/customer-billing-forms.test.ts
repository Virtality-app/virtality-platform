import { describe, expect, it } from 'vitest'
import { setAccessGateTrialFormSchema } from './customer-billing-forms'

const base = { reason: 'Clinic asked', confirmed: true }

describe('setAccessGateTrialFormSchema', () => {
  it('turns the duration into a number', () => {
    expect(
      setAccessGateTrialFormSchema.parse({
        ...base,
        direction: 'extend',
        amount: ' 14 ',
        unit: 'days',
      }),
    ).toMatchObject({ amount: 14, unit: 'days', direction: 'extend' })
  })

  it.each(['0', '1.5', '-3', 'two', ''])(
    'rejects %j as a duration',
    (amount) => {
      const result = setAccessGateTrialFormSchema.safeParse({
        ...base,
        direction: 'extend',
        amount,
        unit: 'days',
      })
      expect(result.error?.issues.map((issue) => issue.path[0])).toEqual([
        'amount',
      ])
    },
  )
})
