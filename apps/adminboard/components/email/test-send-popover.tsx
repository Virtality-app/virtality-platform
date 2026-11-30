'use client'

import { Button } from '@/components/ui/button'
import { Form, FormInput } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { useZodForm } from '@/components/ui/use-zod-form'
import {
  EMAIL_RECIPIENT_DEFAULTS,
  emailRecipientFormSchema,
} from '@/lib/email-recipient-form'
import { FlaskConical } from 'lucide-react'
import { useState } from 'react'

type TestSendPopoverProps = {
  isPending: boolean
  /** Sends the test and reports its own toast. Resolves true when it went out. */
  onSend: (testRecipientEmail: string) => Promise<boolean>
  size?: 'sm' | 'default'
  className?: string
}

/** Test send as a toolbar button with the recipient in a popover. */
export const TestSendPopover = ({
  isPending,
  onSend,
  size = 'sm',
  className,
}: TestSendPopoverProps) => {
  const [open, setOpen] = useState(false)
  const form = useZodForm(emailRecipientFormSchema, {
    defaultValues: EMAIL_RECIPIENT_DEFAULTS,
  })

  const onSubmit = async ({ email }: { email: string }) => {
    if (await onSend(email)) {
      form.reset(EMAIL_RECIPIENT_DEFAULTS)
      setOpen(false)
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type='button'
          variant='outline'
          size={size}
          className={className}
        >
          <FlaskConical className='mr-1.5 size-4' />
          Test send
        </Button>
      </PopoverTrigger>
      <PopoverContent align='end' className='w-80'>
        <Form form={form} onSubmit={onSubmit} className='space-y-3'>
          <FormInput
            control={form.control}
            name='email'
            label='Send a test to'
            description='Saves the draft first. Opt-out footer included.'
            type='email'
            autoFocus
            placeholder='you@example.com'
            required
          />
          <FormSubmitButton
            size='sm'
            pending={isPending}
            pendingLabel='Sending…'
          >
            Send test
          </FormSubmitButton>
        </Form>
      </PopoverContent>
    </Popover>
  )
}
