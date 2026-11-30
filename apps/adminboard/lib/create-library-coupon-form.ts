import {
  COUPON_DURATIONS,
  COUPON_LIBRARY_CURRENCY,
  majorToMinorUnits,
  type CreateLibraryCouponInput,
} from '@virtality/shared/utils'
import { z } from 'zod/v4'

const CURRENCY = COUPON_LIBRARY_CURRENCY.toUpperCase()

/** The Create Coupon form: fields as typed, checked and turned into Stripe input. */
export const createLibraryCouponFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, { error: 'Enter a name' })
      .max(40, { error: 'Keep the name to 40 characters' }),
    discountKind: z.enum(['percent', 'amount']),
    percentOff: z.string(),
    amountMajor: z.string(),
    duration: z.enum(COUPON_DURATIONS),
    durationInMonths: z.string(),
  })
  .superRefine((values, ctx) => {
    if (values.discountKind === 'percent') {
      const percent = Number(values.percentOff)
      if (!values.percentOff.trim() || !(percent > 0 && percent <= 100)) {
        ctx.addIssue({
          code: 'custom',
          path: ['percentOff'],
          message: 'Enter a percentage above 0 and up to 100',
        })
      }
    } else if (!(Number(values.amountMajor) > 0)) {
      ctx.addIssue({
        code: 'custom',
        path: ['amountMajor'],
        message: `Enter a positive ${CURRENCY} amount`,
      })
    }

    if (values.duration === 'repeating') {
      const months = Number(values.durationInMonths)
      if (!Number.isInteger(months) || months < 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['durationInMonths'],
          message: 'Enter a whole number of months, 1 or more',
        })
      }
    }
  })
  .transform((values): CreateLibraryCouponInput => {
    const input: CreateLibraryCouponInput = {
      name: values.name,
      duration: values.duration,
    }
    if (values.discountKind === 'percent') {
      input.percentOff = Number(values.percentOff)
    } else {
      input.amountOff = majorToMinorUnits(Number(values.amountMajor))
    }
    if (values.duration === 'repeating') {
      input.durationInMonths = Number(values.durationInMonths)
    }
    return input
  })

export type CreateLibraryCouponFormValues = z.input<
  typeof createLibraryCouponFormSchema
>

export const CREATE_LIBRARY_COUPON_DEFAULTS: CreateLibraryCouponFormValues = {
  name: '',
  discountKind: 'percent',
  percentOff: '',
  amountMajor: '',
  duration: 'once',
  durationInMonths: '',
}
