'use client'

import { Form, FormInput, FormSelect } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import { SelectItem } from '@/components/ui/select'
import { useZodForm } from '@/components/ui/use-zod-form'
import {
  campaignCouponSelectPlaceholder,
  toDatetimeLocalValue,
} from '@/lib/campaign-window'
import {
  campaignWindowFormSchema,
  EMPTY_CAMPAIGN_WINDOW,
} from '@/lib/campaign-window-form'
import { formatCouponDiscount } from '@/lib/coupon-library-display'
import { notify } from '@/lib/notify'
import {
  useCampaignPickerCoupons,
  useUpsertCampaignWindow,
} from '@virtality/react-query'
import { useEffect } from 'react'
import type { z } from 'zod/v4'
import { CampaignWindowCloseButton } from './campaign-window-close-button'

type SavedWindow = {
  couponId: string
  startsAt: string | null
  endsAt: string | null
}

/** Pick the campaign Coupon and when it applies; save or close the window. */
export function CampaignWindowForm({
  saved,
  canClose,
}: {
  saved: SavedWindow | null
  canClose: boolean
}) {
  const { data: pickerCoupons, isPending: pickerPending } =
    useCampaignPickerCoupons()
  const { mutateAsync: upsertWindow } = useUpsertCampaignWindow()
  const form = useZodForm(campaignWindowFormSchema, {
    defaultValues: EMPTY_CAMPAIGN_WINDOW,
  })

  // Depend on the values, not the object: every refetch (e.g. on window
  // focus) builds a new one, which would wipe unsaved edits.
  const savedCouponId = saved?.couponId
  const savedStartsAt = saved?.startsAt
  const savedEndsAt = saved?.endsAt
  useEffect(() => {
    if (savedCouponId === undefined) return
    form.reset({
      couponId: savedCouponId,
      startsAt: toDatetimeLocalValue(savedStartsAt),
      endsAt: toDatetimeLocalValue(savedEndsAt),
    })
  }, [savedCouponId, savedStartsAt, savedEndsAt, form])

  const onSubmit = async (
    values: z.output<typeof campaignWindowFormSchema>,
  ) => {
    try {
      await upsertWindow(values)
      notify.success('Campaign Window saved')
    } catch (error) {
      notify.error('Failed to save Campaign Window', error)
    }
  }

  return (
    <Form form={form} onSubmit={onSubmit} className='grid gap-6'>
      <FormSelect
        control={form.control}
        name='couponId'
        label='Coupon'
        placeholder={campaignCouponSelectPlaceholder(
          pickerPending,
          pickerCoupons?.length ?? 0,
        )}
        disabled={pickerPending}
        triggerClassName='w-full'
        required
      >
        {(pickerCoupons ?? []).map((coupon) => (
          <SelectItem key={coupon.id} value={coupon.id}>
            {coupon.name ?? coupon.id} ({formatCouponDiscount(coupon)})
          </SelectItem>
        ))}
      </FormSelect>

      <div className='grid gap-6 sm:grid-cols-2 sm:gap-4'>
        <FormInput
          control={form.control}
          name='startsAt'
          label='Starts'
          type='datetime-local'
          required
        />
        <FormInput
          control={form.control}
          name='endsAt'
          label='Ends'
          type='datetime-local'
          required
        />
      </div>

      <div className='flex flex-wrap gap-3'>
        <FormSubmitButton pendingLabel='Saving…'>
          Save Campaign Window
        </FormSubmitButton>
        <CampaignWindowCloseButton disabled={!canClose} />
      </div>
    </Form>
  )
}
