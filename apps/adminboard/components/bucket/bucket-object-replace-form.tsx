'use client'

import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'
import { Form, FormCheckbox, FormFileInput } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import { useZodForm } from '@/components/ui/use-zod-form'
import { bucketObjectReplaceFormSchema } from '@/lib/bucket-object-replace-form'
import { notify } from '@/lib/notify'
import {
  useBucketObjectReferences,
  useReplaceBucketObject,
} from '@virtality/react-query'
import type {
  BucketObjectRow,
  BucketReplaceOutcome,
} from '@virtality/shared/utils'
import { RefreshCw } from 'lucide-react'
import { useWatch } from 'react-hook-form'
import { BucketReferencedObjectWarning } from './bucket-referenced-object-warning'

type BucketObjectReplaceFormProps = {
  object: BucketObjectRow
  onReplaced: (outcome: BucketReplaceOutcome) => void
  onCancel: () => void
}

/** Pick the replacement file and whether the old object goes. */
export function BucketObjectReplaceForm({
  object,
  onReplaced,
  onCancel,
}: BucketObjectReplaceFormProps) {
  const referencesQuery = useBucketObjectReferences(object.objectKey)
  const { mutateAsync: replaceObject } = useReplaceBucketObject()
  const form = useZodForm(bucketObjectReplaceFormSchema, {
    defaultValues: { file: undefined, deleteOldObject: false },
  })
  const deleteOldObject = useWatch({
    control: form.control,
    name: 'deleteOldObject',
  })

  const onSubmit = async ({
    file,
    deleteOldObject,
  }: {
    file: File
    deleteOldObject: boolean
  }) => {
    try {
      const outcome = await replaceObject({
        sourceObjectKey: object.objectKey,
        file,
        deleteOldObject,
      })
      notify.success(`Replaced with ${outcome.newObjectKey}`)
      onReplaced(outcome)
    } catch (error) {
      notify.error('Failed to replace Bucket Object', error)
    }
  }

  return (
    <Form form={form} onSubmit={onSubmit} className='flex flex-col gap-4'>
      <FormFileInput
        control={form.control}
        name='file'
        label='Replacement file'
        required
      />
      <FormCheckbox
        control={form.control}
        name='deleteOldObject'
        label='Delete the previous object after the upload succeeds'
      />
      <BucketReferencedObjectWarning
        references={referencesQuery.data?.references ?? []}
        operation='replace'
        deleteOldObject={deleteOldObject}
      />
      <DialogFooter>
        <Button
          type='button'
          variant='outline'
          onClick={onCancel}
          disabled={form.formState.isSubmitting}
        >
          Cancel
        </Button>
        <FormSubmitButton
          variant={deleteOldObject ? 'destructive' : 'primary'}
          pendingLabel='Replacing…'
        >
          <RefreshCw />
          Replace content
        </FormSubmitButton>
      </DialogFooter>
    </Form>
  )
}
