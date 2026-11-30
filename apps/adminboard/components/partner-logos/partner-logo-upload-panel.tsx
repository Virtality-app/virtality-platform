'use client'

import { BucketUploadSelectedFiles } from '@/components/bucket/bucket-upload-selected-files'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form'
import type { AddPartnerLogoFormValues } from '@/lib/partner-logo-form'
import { Input } from '@virtality/ui/components/input'
import { Spinner } from '@virtality/ui/components/spinner'
import { Upload } from 'lucide-react'
import { useFormContext, useWatch } from 'react-hook-form'

type PartnerLogoUploadPanelProps = {
  targetPrefix: string
  isUploading: boolean
  onUpload: () => void
}

/** Stage logo images and upload them into the category's Bucket folder. */
export function PartnerLogoUploadPanel({
  targetPrefix,
  isUploading,
  onUpload,
}: PartnerLogoUploadPanelProps) {
  const { control } = useFormContext<AddPartnerLogoFormValues>()
  const files = useWatch({ control, name: 'files' })

  return (
    <div className='flex min-w-0 flex-col gap-3'>
      <FormField control={control} name='files' label='Images'>
        {(field) => (
          <Input
            id={field.id}
            name={field.name}
            ref={field.ref}
            onBlur={field.onBlur}
            disabled={field.disabled || isUploading}
            aria-invalid={field['aria-invalid']}
            type='file'
            accept='image/*'
            multiple
            className='file:text-foreground text-transparent'
            onChange={(event) =>
              field.onChange(Array.from(event.target.files ?? []))
            }
          />
        )}
      </FormField>
      <BucketUploadSelectedFiles
        files={files}
        testId='partner-logo-upload-selected-file'
      />
      <p className='text-muted-foreground text-xs'>
        Uploads go to <span className='font-mono'>{targetPrefix}/</span> based
        on the selected category.
      </p>
      <Button
        type='button'
        variant='outline'
        disabled={isUploading}
        onClick={onUpload}
      >
        {isUploading ? <Spinner /> : <Upload className='size-4' />}
        Upload
        {files.length > 1 ? ` ${files.length} files` : ''}
      </Button>
    </div>
  )
}
