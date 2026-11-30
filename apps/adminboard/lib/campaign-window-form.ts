import { z } from 'zod/v4'
import { fromDatetimeLocalValue } from './campaign-window'

/**
 * The Campaign Window: a library Coupon and a start and end, as
 * `datetime-local` values. The output is the upsert call's input.
 */
export const campaignWindowFormSchema = z
  .object({
    couponId: z.string().min(1, { error: 'Pick a Coupon from the library' }),
    startsAt: z.string().min(1, { error: 'Pick when the window starts' }),
    endsAt: z.string().min(1, { error: 'Pick when the window ends' }),
  })
  .superRefine(({ startsAt, endsAt }, context) => {
    if (!startsAt || !endsAt) return
    if (
      fromDatetimeLocalValue(endsAt).getTime() <=
      fromDatetimeLocalValue(startsAt).getTime()
    ) {
      context.addIssue({
        code: 'custom',
        path: ['endsAt'],
        message: 'End must be after the start',
      })
    }
  })
  .transform(({ couponId, startsAt, endsAt }) => ({
    couponId,
    startsAt: fromDatetimeLocalValue(startsAt),
    endsAt: fromDatetimeLocalValue(endsAt),
  }))

export type CampaignWindowFormValues = z.input<typeof campaignWindowFormSchema>

export const EMPTY_CAMPAIGN_WINDOW: CampaignWindowFormValues = {
  couponId: '',
  startsAt: '',
  endsAt: '',
}
