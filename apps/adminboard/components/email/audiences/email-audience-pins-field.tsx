'use client'

import { FormTextarea } from '@/components/ui/form'
import { appendEmailAudiencePin } from '@/lib/email-audience-pin-picker'
import type { EmailAudienceFormState } from '@/lib/email-audience-form'
import { MAX_EMAIL_AUDIENCE_PINS } from '@virtality/shared/types'
import { useFormContext, useWatch } from 'react-hook-form'
import { EmailAudiencePinPicker } from './email-audience-pin-picker'

type EmailAudiencePinsFieldProps = {
  name: 'includeText' | 'excludeText'
  label: string
}

/** Pinned emails, one per line, with a picker that appends a known address. */
export const EmailAudiencePinsField = ({
  name,
  label,
}: EmailAudiencePinsFieldProps) => {
  const form = useFormContext<EmailAudienceFormState>()
  const pinnedText = useWatch({ control: form.control, name })

  return (
    <div className='relative'>
      <FormTextarea
        control={form.control}
        name={name}
        label={`${label} (max ${MAX_EMAIL_AUDIENCE_PINS})`}
        placeholder='One email per line'
        textareaClassName='min-h-28'
      />
      <div className='absolute -top-1.5 right-0'>
        <EmailAudiencePinPicker
          pinnedText={pinnedText}
          onPick={(email) =>
            form.setValue(name, appendEmailAudiencePin(pinnedText, email), {
              shouldDirty: true,
              shouldValidate: true,
            })
          }
        />
      </div>
    </div>
  )
}
