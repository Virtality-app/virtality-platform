import { z } from 'zod/v4'

/** A Coupon name: required, at most 40 characters (Stripe's limit). */
export const libraryCouponNameFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: 'Enter a name' })
    .max(40, { error: 'Keep the name to 40 characters' }),
})
