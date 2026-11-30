'use client'

import { Form, FormInput, FormSelect } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import { SelectItem } from '@/components/ui/select'
import { useZodForm } from '@/components/ui/use-zod-form'
import {
  EMAIL_OPT_OUT_DEFAULTS,
  emailOptOutFormSchema,
} from '@/lib/email-recipient-form'
import { notify } from '@/lib/notify'
import { useRecordEmailOptOut } from '@virtality/react-query'
import type { EmailOptOutScope } from '@virtality/shared/types'
import { listAdminEmailTopics } from '@virtality/shared/utils'
import { ShieldOff } from 'lucide-react'
import type { z } from 'zod/v4'

const topics = listAdminEmailTopics()

type RecordEmailOptOutFormProps = {
  onRecorded?: () => void
}

/** Admins record an Opt-out on a recipient's request. There is no undo. */
export const RecordEmailOptOutForm = ({
  onRecorded,
}: RecordEmailOptOutFormProps) => {
  const { mutateAsync: recordOptOut } = useRecordEmailOptOut()
  const form = useZodForm(emailOptOutFormSchema, {
    defaultValues: EMAIL_OPT_OUT_DEFAULTS,
  })

  const onSubmit = async ({
    email,
    scope,
    note,
  }: z.output<typeof emailOptOutFormSchema>) => {
    try {
      await recordOptOut({ email, scope: scope as EmailOptOutScope, note })
      notify.success(`Opt-out recorded for ${email}`)
      form.reset(EMAIL_OPT_OUT_DEFAULTS)
      onRecorded?.()
    } catch (error) {
      notify.error('Failed to record opt-out', error)
    }
  }

  return (
    <Form form={form} onSubmit={onSubmit} className='space-y-4'>
      <FormInput
        control={form.control}
        name='email'
        label='Email'
        type='email'
        placeholder='person@example.com'
        required
      />
      <FormSelect control={form.control} name='scope' label='Scope' required>
        <SelectItem value='all'>All admin emails</SelectItem>
        {topics.map((topic) => (
          <SelectItem key={topic.id} value={topic.id}>
            {topic.label}
          </SelectItem>
        ))}
      </FormSelect>
      <FormInput
        control={form.control}
        name='note'
        label='Note'
        description='Optional. Where the request came from.'
        placeholder='e.g. asked via support on 12 Sep'
      />
      <p className='text-muted-foreground text-sm'>
        This can&apos;t be undone.
      </p>
      <FormSubmitButton variant='destructive' pendingLabel='Recording…'>
        <ShieldOff className='size-4' />
        Record opt-out
      </FormSubmitButton>
    </Form>
  )
}
