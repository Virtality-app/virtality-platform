'use client'

import { Form, FormInput } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import { useZodForm } from '@/components/ui/use-zod-form'
import {
  EMAIL_RECIPIENT_DEFAULTS,
  emailRecipientFormSchema,
} from '@/lib/email-recipient-form'
import { notify } from '@/lib/notify'
import { useSendEmailTemplate } from '@virtality/react-query'
import { Send } from 'lucide-react'

type SystemEmailSendFormProps = {
  templateId: string
}

/** Sends one System Email, with sample data, to an address an admin types. */
export const SystemEmailSendForm = ({
  templateId,
}: SystemEmailSendFormProps) => {
  const { mutateAsync: sendEmail } = useSendEmailTemplate()
  const form = useZodForm(emailRecipientFormSchema, {
    defaultValues: EMAIL_RECIPIENT_DEFAULTS,
  })

  const onSubmit = async ({ email }: { email: string }) => {
    try {
      await sendEmail({ templateId, recipientEmail: email })
      notify.success(`Email sent to ${email}`)
      form.reset(EMAIL_RECIPIENT_DEFAULTS)
    } catch (error) {
      notify.error('Failed to send email', error)
    }
  }

  return (
    <Form
      form={form}
      onSubmit={onSubmit}
      className='flex flex-col gap-3 sm:flex-row sm:items-start'
    >
      <FormInput
        control={form.control}
        name='email'
        label='Recipient email'
        type='email'
        placeholder='recipient@example.com'
        className='flex-1'
        required
      />
      <FormSubmitButton pendingLabel='Sending…' className='sm:mt-7'>
        <Send className='size-4' />
        Send
      </FormSubmitButton>
    </Form>
  )
}
