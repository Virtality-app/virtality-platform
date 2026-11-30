'use client'

import { FormTextarea } from '@/components/ui/form'
import type { TranslationEditFormValues } from '@/lib/translation-edit-form'
import { useFormContext } from 'react-hook-form'

type TranslationFieldProps = {
  name: keyof TranslationEditFormValues
  label: string
  hint?: string
}

/** One locale's text. A dropped placeholder shows as the field's error. */
export function TranslationField({ name, label, hint }: TranslationFieldProps) {
  const { control } = useFormContext<TranslationEditFormValues>()

  return (
    <FormTextarea
      control={control}
      name={name}
      label={label}
      description={hint}
    />
  )
}
