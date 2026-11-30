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
import { Form, FormCheckbox, FormInput } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import type { BillingActionFormValues } from '@/lib/billing-action-form'
import { useEffect, type ReactNode } from 'react'
import type { Control, SubmitHandler, UseFormReturn } from 'react-hook-form'

type BillingActionDialogProps<
  TValues extends BillingActionFormValues,
  TOutput,
> = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: ReactNode
  /** A form whose schema extends `billingActionFormSchema`. */
  form: UseFormReturn<TValues, unknown, TOutput>
  onSubmit: SubmitHandler<TOutput>
  /** The sentence the confirmation tick agrees to. */
  confirmText: string
  submitLabel: string
  pendingLabel: string
  cancelLabel?: string
  /** Red submit, for actions that take something away. */
  destructive?: boolean
  submitDisabled?: boolean
  /** The action's own fields and preview, above the reason. */
  children?: ReactNode
}

/**
 * The frame for a customer billing action: the action's fields, a reason for
 * the audit trail, a confirmation tick and the submit button. The form resets
 * when the dialog closes.
 */
export function BillingActionDialog<
  TValues extends BillingActionFormValues,
  TOutput,
>({
  open,
  onOpenChange,
  title,
  description,
  form,
  onSubmit,
  confirmText,
  submitLabel,
  pendingLabel,
  cancelLabel = 'Cancel',
  destructive = false,
  submitDisabled = false,
  children,
}: BillingActionDialogProps<TValues, TOutput>) {
  // Every billing form has `reason` and `confirmed`; narrow to just those.
  const control = form.control as unknown as Control<BillingActionFormValues>

  useEffect(() => {
    if (!open) form.reset()
  }, [open, form])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <Form form={form} onSubmit={onSubmit}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>

          <div className='space-y-4 py-4'>
            {children}
            <FormInput
              control={control}
              name='reason'
              label='Reason'
              placeholder='Support note for the audit trail'
              autoComplete='off'
              required
            />
            <FormCheckbox
              control={control}
              name='confirmed'
              label={confirmText}
            />
          </div>

          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              onClick={() => onOpenChange(false)}
              disabled={form.formState.isSubmitting}
            >
              {cancelLabel}
            </Button>
            <FormSubmitButton
              variant={destructive ? 'destructive' : 'primary'}
              pendingLabel={pendingLabel}
              disabled={submitDisabled}
            >
              {submitLabel}
            </FormSubmitButton>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
