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
import {
  EMAIL_RECIPIENT_DEFAULTS,
  emailRecipientFormSchema,
} from '@/lib/email-recipient-form'
import { notify } from '@/lib/notify'
import { useEffect, type ReactNode } from 'react'

type SendCodeEmailDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: ReactNode
  /** Toast title when the send fails, such as "Failed to send Access Code email". */
  failureMessage: string
  /** True when the code can't be emailed, such as an inactive code. */
  sendDisabled?: boolean
  onSend: (recipientEmail: string) => Promise<unknown>
}

/** Emails a Promotion Code or Access Code to one address. */
export function SendCodeEmailDialog({
  open,
  onOpenChange,
  title,
  description,
  failureMessage,
  sendDisabled,
  onSend,
}: SendCodeEmailDialogProps) {
  const form = useZodForm(emailRecipientFormSchema, {
    defaultValues: EMAIL_RECIPIENT_DEFAULTS,
  })

  useEffect(() => {
    if (!open) form.reset(EMAIL_RECIPIENT_DEFAULTS)
  }, [open, form])

  const onSubmit = async ({ email }: { email: string }) => {
    try {
      await onSend(email)
      notify.success(`Email sent to ${email}`)
      onOpenChange(false)
    } catch (error) {
      notify.error(failureMessage, error)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <Form form={form} onSubmit={onSubmit}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <div className='grid gap-4 py-4'>
            <FormInput
              control={form.control}
              name='email'
              label='Recipient email'
              type='email'
              autoComplete='email'
              placeholder='clinician@clinic.example'
              required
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
            <FormSubmitButton disabled={sendDisabled} pendingLabel='Sending…'>
              Send
            </FormSubmitButton>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
