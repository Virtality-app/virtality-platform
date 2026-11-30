import { describe, expect, it } from 'vitest'
import { billingActionFormSchema } from './billing-action-form'

describe('billingActionFormSchema', () => {
  it('trims the reason and accepts a ticked confirmation', () => {
    expect(
      billingActionFormSchema.parse({ reason: '  Refund ', confirmed: true }),
    ).toEqual({ reason: 'Refund', confirmed: true })
  })

  it('asks for a real reason and the tick', () => {
    const result = billingActionFormSchema.safeParse({
      reason: ' ab ',
      confirmed: false,
    })
    expect(result.success).toBe(false)
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual([
      'reason',
      'confirmed',
    ])
  })
})
