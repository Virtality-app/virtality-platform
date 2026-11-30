'use client'

import { FormField } from '@/components/ui/form'
import type { PartnerLogoFormValues } from '@/lib/partner-logo-form'
import { bucketCdnUrl } from '@virtality/shared/utils'
import type { ReactNode } from 'react'
import { useFormContext } from 'react-hook-form'

type PartnerLogoImageFieldProps = {
  /** A line under the key, such as the assignment progress. */
  footer?: ReactNode
}

/** The chosen Bucket image: preview and key, or a hint when there is none. */
export function PartnerLogoImageField({ footer }: PartnerLogoImageFieldProps) {
  const { control } = useFormContext<PartnerLogoFormValues>()

  return (
    <FormField control={control} name='objectKey' label='Image' required>
      {(field) =>
        field.value ? (
          <div id={field.id} className='flex min-w-0 flex-col gap-2'>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={bucketCdnUrl(field.value)}
              alt=''
              className='block h-12 w-fit max-w-28 rounded'
            />
            <p
              className='text-muted-foreground truncate font-mono text-xs'
              title={field.value}
            >
              {field.value}
            </p>
            {footer}
          </div>
        ) : (
          <p id={field.id} className='text-muted-foreground text-sm'>
            No image yet. Pick one from the Bucket or upload one.
          </p>
        )
      }
    </FormField>
  )
}
