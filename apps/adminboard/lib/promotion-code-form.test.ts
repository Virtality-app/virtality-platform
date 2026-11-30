import { describe, expect, it } from 'vitest'
import { createPromotionCodeFormSchema } from './promotion-code-form'

const now = () => Date.parse('2026-06-01T12:00')
const schema = createPromotionCodeFormSchema(now)
const blank = { code: '', expiresAt: '', maxRedemptions: '' }

const messages = (values: typeof blank) =>
  schema.safeParse(values).error?.issues.map((issue) => issue.message)

describe('createPromotionCodeFormSchema', () => {
  it('turns blank fields into nulls', () => {
    expect(schema.parse(blank)).toEqual({
      code: null,
      expiresAt: null,
      maxRedemptions: null,
    })
  })

  it('converts the expiry to Unix seconds and the cap to a number', () => {
    expect(
      schema.parse({
        code: ' SAVE20 ',
        expiresAt: '2026-07-01T00:00',
        maxRedemptions: '5',
      }),
    ).toEqual({
      code: 'SAVE20',
      expiresAt: Math.floor(Date.parse('2026-07-01T00:00') / 1000),
      maxRedemptions: 5,
    })
  })

  it('rejects reserved prefixes, past expiries and bad caps', () => {
    expect(
      messages({
        code: 'go-123',
        expiresAt: '2026-05-01T00:00',
        maxRedemptions: '1.5',
      }),
    ).toEqual([
      "Codes can't start with TE- or GO-",
      'Pick a time in the future',
      'Enter a whole number above 0',
    ])
  })
})
