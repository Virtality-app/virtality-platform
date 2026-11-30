import { describe, expect, it } from 'vitest'
import {
  campaignWindowFormSchema,
  EMPTY_CAMPAIGN_WINDOW,
} from './campaign-window-form'

const issues = (values: typeof EMPTY_CAMPAIGN_WINDOW) =>
  campaignWindowFormSchema
    .safeParse(values)
    .error?.issues.map((issue) => [issue.path[0], issue.message])

describe('campaignWindowFormSchema', () => {
  it('asks for every field', () => {
    expect(issues(EMPTY_CAMPAIGN_WINDOW)).toEqual([
      ['couponId', 'Pick a Coupon from the library'],
      ['startsAt', 'Pick when the window starts'],
      ['endsAt', 'Pick when the window ends'],
    ])
  })

  it('needs the end after the start', () => {
    expect(
      issues({
        couponId: 'c1',
        startsAt: '2026-12-01T10:00',
        endsAt: '2026-12-01T10:00',
      }),
    ).toEqual([['endsAt', 'End must be after the start']])
  })

  it('turns the values into dates', () => {
    expect(
      campaignWindowFormSchema.parse({
        couponId: 'c1',
        startsAt: '2026-12-01T10:00',
        endsAt: '2026-12-08T10:00',
      }),
    ).toEqual({
      couponId: 'c1',
      startsAt: new Date('2026-12-01T10:00'),
      endsAt: new Date('2026-12-08T10:00'),
    })
  })
})
