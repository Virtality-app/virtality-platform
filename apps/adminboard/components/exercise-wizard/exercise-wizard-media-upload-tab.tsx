'use client'

import { Button } from '@/components/ui/button'
import { FormField, FormInput } from '@/components/ui/form'
import type { ExerciseMediaUploadFormValues } from '@/lib/exercise-media-upload-form'
import { Input } from '@virtality/ui/components/input'
import { Spinner } from '@virtality/ui/components/spinner'
import { Upload } from 'lucide-react'
import type { Control } from 'react-hook-form'

type ExerciseWizardMediaUploadTabProps = {
  slot: 'image' | 'video'
  control: Control<ExerciseMediaUploadFormValues>
  isPending: boolean
  onFileChange: (file: File | null) => void
  onUpload: () => void
}

/**
 * Target folder and file for one media slot. It sits inside the wizard's
 * own form, so Upload validates and runs instead of submitting.
 */
export function ExerciseWizardMediaUploadTab({
  slot,
  control,
  isPending,
  onFileChange,
  onUpload,
}: ExerciseWizardMediaUploadTabProps) {
  const accept = slot === 'image' ? 'image/*' : 'video/mp4,video/*'

  return (
    <div className='space-y-3'>
      <FormInput
        control={control}
        name='targetPrefix'
        label='Target folder'
        autoComplete='off'
      />
      <FormField control={control} name='file' label='File' required>
        {(field) => (
          <Input
            id={field.id}
            name={field.name}
            ref={field.ref}
            onBlur={field.onBlur}
            disabled={field.disabled}
            aria-invalid={field['aria-invalid']}
            type='file'
            accept={accept}
            onChange={(event) => {
              const file = event.target.files?.[0]
              field.onChange(file)
              onFileChange(file ?? null)
            }}
          />
        )}
      </FormField>
      <Button type='button' disabled={isPending} onClick={onUpload}>
        {isPending ? (
          <Spinner className='size-4' />
        ) : (
          <Upload className='size-4' />
        )}
        Upload
      </Button>
    </div>
  )
}
