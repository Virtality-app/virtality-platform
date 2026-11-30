'use client'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Form, FormInput, FormSelect } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import { SelectItem } from '@/components/ui/select'
import { useZodForm } from '@/components/ui/use-zod-form'
import {
  CREATE_LIBRARY_COUPON_DEFAULTS,
  createLibraryCouponFormSchema,
} from '@/lib/create-library-coupon-form'
import { notify } from '@/lib/notify'
import { useCreateLibraryCoupon } from '@virtality/react-query'
import {
  COUPON_LIBRARY_CURRENCY,
  type CreateLibraryCouponInput,
} from '@virtality/shared/utils'
import { useEffect } from 'react'

type CreateLibraryCouponDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const CURRENCY = COUPON_LIBRARY_CURRENCY.toUpperCase()

export function CreateLibraryCouponDialog({
  open,
  onOpenChange,
}: CreateLibraryCouponDialogProps) {
  const { mutateAsync: createLibraryCoupon } = useCreateLibraryCoupon()
  const form = useZodForm(createLibraryCouponFormSchema, {
    defaultValues: CREATE_LIBRARY_COUPON_DEFAULTS,
  })
  const discountKind = form.watch('discountKind')
  const duration = form.watch('duration')

  useEffect(() => {
    if (!open) form.reset(CREATE_LIBRARY_COUPON_DEFAULTS)
  }, [open, form])

  const onSubmit = async (input: CreateLibraryCouponInput) => {
    try {
      const created = await createLibraryCoupon(input)
      notify.success(`Created ${created.name ?? created.id}`)
      onOpenChange(false)
    } catch (error) {
      notify.error('Failed to create Coupon', error)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-lg'>
        <Form form={form} onSubmit={onSubmit}>
          <DialogHeader>
            <DialogTitle>Create Coupon</DialogTitle>
            <DialogDescription>
              Stripe is source of truth. Duration and discount are fixed at
              create. Amount-off uses catalog currency ({CURRENCY}).
            </DialogDescription>
          </DialogHeader>
          <div className='grid gap-4 py-4'>
            <FormInput
              control={form.control}
              name='name'
              label='Name'
              maxLength={40}
              required
            />
            <FormSelect
              control={form.control}
              name='discountKind'
              label='Discount type'
              required
            >
              <SelectItem value='percent'>Percent off</SelectItem>
              <SelectItem value='amount'>Amount off</SelectItem>
            </FormSelect>
            {discountKind === 'percent' ? (
              <FormInput
                control={form.control}
                name='percentOff'
                label='Percent off'
                type='number'
                inputMode='decimal'
                min={0.01}
                max={100}
                step='any'
                required
              />
            ) : (
              <FormInput
                control={form.control}
                name='amountMajor'
                label={`Amount off (${CURRENCY})`}
                type='number'
                inputMode='decimal'
                min={0.01}
                step='0.01'
                required
              />
            )}
            <FormSelect
              control={form.control}
              name='duration'
              label='Duration'
              required
            >
              <SelectItem value='once'>Once</SelectItem>
              <SelectItem value='repeating'>Repeating</SelectItem>
              <SelectItem value='forever'>Forever</SelectItem>
            </FormSelect>
            {duration === 'repeating' ? (
              <FormInput
                control={form.control}
                name='durationInMonths'
                label='Duration in months'
                type='number'
                inputMode='numeric'
                min={1}
                step={1}
                required
              />
            ) : null}
          </div>
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              onClick={() => onOpenChange(false)}
              disabled={form.formState.isSubmitting}
            >
              Cancel
            </Button>
            <FormSubmitButton pendingLabel='Creating…'>
              Create Coupon
            </FormSubmitButton>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
