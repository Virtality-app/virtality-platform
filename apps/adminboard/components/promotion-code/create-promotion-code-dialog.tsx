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
import { Form, FormInput } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import { useZodForm } from '@/components/ui/use-zod-form'
import { notify } from '@/lib/notify'
import {
  CREATE_PROMOTION_CODE_DEFAULTS,
  createPromotionCodeFormSchema,
} from '@/lib/promotion-code-form'
import { useCreatePromotionCode } from '@virtality/react-query'
import { useEffect, useMemo } from 'react'
import type { z } from 'zod/v4'

type CreatePromotionCodeDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  couponId: string
  couponName: string | null
  couponArchived: boolean
}

type CreatePromotionCodeOutput = z.output<
  ReturnType<typeof createPromotionCodeFormSchema>
>

export function CreatePromotionCodeDialog({
  open,
  onOpenChange,
  couponId,
  couponName,
  couponArchived,
}: CreatePromotionCodeDialogProps) {
  const { mutateAsync: createPromotionCode } = useCreatePromotionCode()
  const schema = useMemo(() => createPromotionCodeFormSchema(), [])
  const form = useZodForm(schema, {
    defaultValues: CREATE_PROMOTION_CODE_DEFAULTS,
  })

  useEffect(() => {
    if (!open) form.reset(CREATE_PROMOTION_CODE_DEFAULTS)
  }, [open, form])

  const onSubmit = async (values: CreatePromotionCodeOutput) => {
    try {
      const result = await createPromotionCode({ couponId, ...values })
      notify.success(`Promotion Code ${result.code} created`)
      onOpenChange(false)
    } catch (error) {
      notify.error('Failed to create Promotion Code', error)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <Form form={form} onSubmit={onSubmit}>
          <DialogHeader>
            <DialogTitle>Create Promotion Code</DialogTitle>
            <DialogDescription>
              Nested under Coupon {couponName ?? couponId}.
              {couponArchived
                ? ' This Coupon is archived, so it takes no new codes.'
                : null}
            </DialogDescription>
          </DialogHeader>
          <div className='grid gap-4 py-4'>
            <FormInput
              control={form.control}
              name='code'
              label='Code'
              description='Optional. Leave blank and Stripe generates one.'
              placeholder='SAVE20'
              autoComplete='off'
            />
            <FormInput
              control={form.control}
              name='expiresAt'
              label='Expires at'
              description='Optional. Leave blank for no expiry.'
              type='datetime-local'
            />
            <FormInput
              control={form.control}
              name='maxRedemptions'
              label='Max redemptions'
              description='Optional. Leave blank for unlimited.'
              inputMode='numeric'
              placeholder='Unlimited'
            />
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
            <FormSubmitButton
              disabled={couponArchived}
              pendingLabel='Creating…'
            >
              Create
            </FormSubmitButton>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
