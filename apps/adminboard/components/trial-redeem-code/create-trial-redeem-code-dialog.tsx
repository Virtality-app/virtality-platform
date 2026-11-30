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
import { Form, FormInput, FormSelect, FormTextarea } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import { SelectItem } from '@/components/ui/select'
import { useZodForm } from '@/components/ui/use-zod-form'
import { notify } from '@/lib/notify'
import {
  CREATE_TRIAL_REDEEM_CODE_DEFAULTS,
  createTrialRedeemCodeFormSchema,
  NO_VARIANT_VALUE,
} from '@/lib/trial-redeem-code-form'
import {
  useAssignablePlanVariants,
  useCreateTrialRedeemCode,
} from '@virtality/react-query'
import {
  DEFAULT_TRIAL_REDEEM_DAYS,
  TRIAL_REDEEM_CODE_MODES,
  TRIAL_REDEEM_CODE_MODE_LABELS,
} from '@virtality/shared/utils'
import { useEffect } from 'react'
import { useWatch } from 'react-hook-form'
import type { z } from 'zod/v4'

type CreateTrialRedeemCodeDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CreateTrialRedeemCodeDialog({
  open,
  onOpenChange,
}: CreateTrialRedeemCodeDialogProps) {
  const { mutateAsync: createTrialRedeemCode } = useCreateTrialRedeemCode()
  const variantsQuery = useAssignablePlanVariants(open)
  const variants = variantsQuery.data?.variants ?? []
  const form = useZodForm(createTrialRedeemCodeFormSchema, {
    defaultValues: CREATE_TRIAL_REDEEM_CODE_DEFAULTS,
  })
  const mode = useWatch({ control: form.control, name: 'mode' })

  useEffect(() => {
    if (!open) form.reset(CREATE_TRIAL_REDEEM_CODE_DEFAULTS)
  }, [open, form])

  // Trial days are hidden for Free codes, so they must not block the submit.
  useEffect(() => {
    if (mode !== 'trial_grant') form.resetField('trialDays')
  }, [mode, form])

  const onSubmit = async (
    input: z.output<typeof createTrialRedeemCodeFormSchema>,
  ) => {
    try {
      const created = await createTrialRedeemCode(input)
      notify.success(`Created ${created.code}`)
      onOpenChange(false)
    } catch (error) {
      notify.error('Failed to create Access Code', error)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <Form form={form} onSubmit={onSubmit}>
          <DialogHeader>
            <DialogTitle>Create Access Code</DialogTitle>
            <DialogDescription>
              Generates a one-time `GO-` bearer code. Choose Free for permanent
              Free access or Trial for a no-card Free trial (default{' '}
              {DEFAULT_TRIAL_REDEEM_DAYS} days).
            </DialogDescription>
          </DialogHeader>
          <div className='grid gap-4 py-4'>
            <FormSelect
              control={form.control}
              name='mode'
              label='Mode'
              required
            >
              {TRIAL_REDEEM_CODE_MODES.map((option) => (
                <SelectItem key={option} value={option}>
                  {TRIAL_REDEEM_CODE_MODE_LABELS[option]}
                </SelectItem>
              ))}
            </FormSelect>
            {mode === 'trial_grant' ? (
              <FormInput
                control={form.control}
                name='trialDays'
                label='Trial days'
                description={`Optional. Leave blank for ${DEFAULT_TRIAL_REDEEM_DAYS} days.`}
                inputMode='numeric'
                placeholder={String(DEFAULT_TRIAL_REDEEM_DAYS)}
              />
            ) : null}
            <FormSelect
              control={form.control}
              name='variantName'
              label='Plan variant'
              description='Optional.'
              disabled={variantsQuery.isPending}
            >
              <SelectItem value={NO_VARIANT_VALUE}>No variant</SelectItem>
              {variants.map((variant) => (
                <SelectItem key={variant.name} value={variant.name}>
                  {variant.label}
                </SelectItem>
              ))}
            </FormSelect>
            <FormTextarea
              control={form.control}
              name='note'
              label='Note'
              description='Optional. Why this code was issued.'
              placeholder='Why this code was issued'
              rows={3}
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
            <FormSubmitButton pendingLabel='Creating…'>Create</FormSubmitButton>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
