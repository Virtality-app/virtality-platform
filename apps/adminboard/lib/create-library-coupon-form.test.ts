import { describe, expect, it } from 'vitest'
import {
  CREATE_LIBRARY_COUPON_DEFAULTS,
  createLibraryCouponFormSchema,
} from './create-library-coupon-form'

const parse = (values: Partial<typeof CREATE_LIBRARY_COUPON_DEFAULTS>) =>
  createLibraryCouponFormSchema.safeParse({
    ...CREATE_LIBRARY_COUPON_DEFAULTS,
    ...values,
  })

const errorPaths = (result: ReturnType<typeof parse>) =>
  result.success ? [] : result.error.issues.map((issue) => issue.path[0])

describe('createLibraryCouponFormSchema', () => {
  it('turns a percent-off coupon into Stripe input', () => {
    const result = parse({ name: ' Spring ', percentOff: '25' })
    expect(result.success && result.data).toEqual({
      name: 'Spring',
      duration: 'once',
      percentOff: 25,
    })
  })

  it('converts amount off to minor units and keeps repeating months', () => {
    const result = parse({
      name: 'Launch',
      discountKind: 'amount',
      amountMajor: '12.5',
      duration: 'repeating',
      durationInMonths: '3',
    })
    expect(result.success && result.data).toEqual({
      name: 'Launch',
      duration: 'repeating',
      amountOff: 1250,
      durationInMonths: 3,
    })
  })

  it('flags each invalid field on its own path', () => {
    expect(errorPaths(parse({ percentOff: '120' }))).toEqual([
      'name',
      'percentOff',
    ])
    expect(
      errorPaths(
        parse({
          name: 'X',
          discountKind: 'amount',
          amountMajor: '0',
          duration: 'repeating',
          durationInMonths: '1.5',
        }),
      ),
    ).toEqual(['amountMajor', 'durationInMonths'])
  })
})
