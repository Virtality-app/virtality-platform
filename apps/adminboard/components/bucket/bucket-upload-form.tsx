'use client'

import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'
import { Form, FormField, FormInput } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import { useZodForm } from '@/components/ui/use-zod-form'
import { bucketUploadFormSchema } from '@/lib/bucket-upload-form'
import { notify } from '@/lib/notify'
import { useUploadBucketObjects } from '@virtality/react-query'
import { normalizeBucketPrefix } from '@virtality/shared/utils'
import { Input } from '@virtality/ui/components/input'
import { Upload } from 'lucide-react'
import { useWatch } from 'react-hook-form'
import type { BucketUploadOutcome } from './bucket-upload-results'
import { BucketUploadSelectedFiles } from './bucket-upload-selected-files'

type BucketUploadFormProps = {
  currentPrefix: string
  onUploaded: (outcome: BucketUploadOutcome) => void
  onCancel: () => void
}

/** Pick a target folder and files, then upload. */
export function BucketUploadForm({
  currentPrefix,
  onUploaded,
  onCancel,
}: BucketUploadFormProps) {
  const { mutateAsync: uploadObjects } = useUploadBucketObjects()
  const form = useZodForm(bucketUploadFormSchema, {
    defaultValues: {
      targetPrefix: normalizeBucketPrefix(currentPrefix).replace(/\/$/, ''),
      files: [],
    },
  })
  const files = useWatch({ control: form.control, name: 'files' })

  const onSubmit = async ({
    targetPrefix,
    files,
  }: {
    targetPrefix: string
    files: File[]
  }) => {
    try {
      const outcome = await uploadObjects({ targetPrefix, files })
      if (outcome.failures.length === 0) {
        notify.success(
          `Uploaded ${outcome.uploads.length} file${outcome.uploads.length === 1 ? '' : 's'}`,
        )
      } else {
        notify.warning(
          `${outcome.uploads.length} uploaded, ${outcome.failures.length} failed`,
        )
      }
      onUploaded(outcome)
    } catch (error) {
      notify.error('Upload failed', error)
    }
  }

  return (
    <Form
      form={form}
      onSubmit={onSubmit}
      className='flex min-w-0 flex-col gap-4'
    >
      <FormInput
        control={form.control}
        name='targetPrefix'
        label='Target folder'
        description='Defaults to the current folder. Uploading into a new path creates that folder.'
        placeholder='images/thumbs'
        inputClassName='font-mono text-xs'
        autoComplete='off'
      />
      <FormField control={form.control} name='files' label='Files' required>
        {(field) => (
          <Input
            id={field.id}
            name={field.name}
            ref={field.ref}
            onBlur={field.onBlur}
            disabled={field.disabled}
            aria-invalid={field['aria-invalid']}
            aria-required={field['aria-required']}
            type='file'
            multiple
            className='file:text-foreground text-transparent'
            onChange={(event) =>
              field.onChange(Array.from(event.target.files ?? []))
            }
          />
        )}
      </FormField>
      <BucketUploadSelectedFiles files={files ?? []} />
      <DialogFooter>
        <Button
          type='button'
          variant='outline'
          onClick={onCancel}
          disabled={form.formState.isSubmitting}
        >
          Cancel
        </Button>
        <FormSubmitButton pendingLabel='Uploading…'>
          <Upload />
          Upload
        </FormSubmitButton>
      </DialogFooter>
    </Form>
  )
}
