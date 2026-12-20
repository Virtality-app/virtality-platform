'use client'

import { FormField } from '@/components/ui/form'
import type { AssignGameGuideFormValues } from '@/lib/game-guide'
import { useFormContext } from 'react-hook-form'

/** The chosen MP4's Bucket key, or a hint when there is none yet. */
export function GameGuideKeyField() {
  const { control } = useFormContext<AssignGameGuideFormValues>()

  return (
    <FormField control={control} name='objectKey' label='Video' required>
      {(field) => (
        <p
          id={field.id}
          title={field.value || undefined}
          className={
            field.value
              ? 'text-muted-foreground truncate font-mono text-xs'
              : 'text-muted-foreground text-sm'
          }
        >
          {field.value ||
            'No video yet. Pick one from the Bucket or upload one.'}
        </p>
      )}
    </FormField>
  )
}
