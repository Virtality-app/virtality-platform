'use client'

import { BucketUploadSelectedFiles } from '@/components/bucket/bucket-upload-selected-files'
import { Button } from '@/components/ui/button'
import { FormField, FormInput } from '@/components/ui/form'
import type { MosaicAddMediaFormValues } from '@/lib/mosaic-add-media-form'
import { Input } from '@virtality/ui/components/input'
import { Spinner } from '@virtality/ui/components/spinner'
import { Upload } from 'lucide-react'
import { useFormContext, useWatch } from 'react-hook-form'

const MOSAIC_MEDIA_ACCEPT =
  'image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime,.mov'

type MosaicAddMediaUploadPanelProps = {
  isUploading: boolean
  onUpload: () => void
}

/** Choose a Bucket folder and media files, then upload them. */
export function MosaicAddMediaUploadPanel({
  isUploading,
  onUpload,
}: MosaicAddMediaUploadPanelProps) {
  const { control } = useFormContext<MosaicAddMediaFormValues>()
  const files = useWatch({ control, name: 'files' })

  return (
    <div className='flex min-w-0 flex-col gap-3'>
      <FormInput
        control={control}
        name='targetPrefix'
        label='Target folder'
        description='Defaults to the bucket root. Upload into any folder you choose; no mosaic-specific prefix is required.'
        placeholder='images/campaigns'
        autoComplete='off'
      />
      <FormField control={control} name='files' label='Media files'>
        {(field) => (
          <Input
            id={field.id}
            name={field.name}
            ref={field.ref}
            onBlur={field.onBlur}
            disabled={field.disabled || isUploading}
            aria-invalid={field['aria-invalid']}
            type='file'
            accept={MOSAIC_MEDIA_ACCEPT}
            multiple
            className='file:text-foreground text-transparent'
            onChange={(event) =>
              field.onChange(Array.from(event.target.files ?? []))
            }
          />
        )}
      </FormField>
      <BucketUploadSelectedFiles files={files} testId='mosaic-upload-file' />
      <Button
        type='button'
        variant='outline'
        disabled={isUploading}
        onClick={onUpload}
      >
        {isUploading ? <Spinner /> : <Upload className='size-4' />}
        Upload
      </Button>
    </div>
  )
}
