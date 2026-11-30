'use client'

import { FormField, FormInput } from '@/components/ui/form'
import type { PartnerLogoFormValues } from '@/lib/partner-logo-form'
import {
  PARTNER_LOGO_CATEGORIES,
  PARTNER_LOGO_CATEGORY_LABELS,
} from '@/lib/partner-logos'
import { useFormContext } from 'react-hook-form'

/** Alt text and category, shared by Add and Edit. */
export function PartnerLogoDetailsFields() {
  const { control } = useFormContext<PartnerLogoFormValues>()

  return (
    <>
      <FormInput
        control={control}
        name='alt'
        label='Alt text'
        placeholder='Accessible description of the logo'
        required
      />
      <FormField control={control} name='category' label='Category' required>
        {(field) => (
          <select
            {...field}
            className='bg-background w-full rounded-md border px-3 py-2 text-sm'
          >
            {PARTNER_LOGO_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {PARTNER_LOGO_CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
        )}
      </FormField>
    </>
  )
}
