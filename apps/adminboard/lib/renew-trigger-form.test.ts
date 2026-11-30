import { describe, expect, it } from 'vitest'
import { renewTriggerFormSchema } from './renew-trigger-form'

describe('renewTriggerFormSchema', () => {
  it('turns days into a number', () => {
    expect(
      renewTriggerFormSchema.parse({ daysBefore: ' 7 ', active: false }),
    ).toEqual({ daysBefore: 7, active: false })
  })

  it('asks for a whole number above 0', () => {
    for (const daysBefore of ['', '0', '1.5', '-3']) {
      expect(
        renewTriggerFormSchema.safeParse({ daysBefore, active: true }).error
          ?.issues[0]?.message,
      ).toBe('Enter a whole number of days above 0')
    }
  })
})
