'use client'

import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'
import { Form, FormInput } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import { useZodForm } from '@/components/ui/use-zod-form'
import type { BucketTargetFormSchema } from '@/lib/bucket-target-form'
import { notify } from '@/lib/notify'
import type { ReactNode } from 'react'

export type BucketTargetFormProps = {
  schema: BucketTargetFormSchema
  defaultTarget: string
  targetLabel: string
  targetDescription: ReactNode
  submitLabel: string
  pendingLabel: string
  failureMessage: string
  /** Runs the operation on the parsed destination. Rejects on failure. */
  onSubmit: (destination: string) => Promise<void>
  onCancel: () => void
  submitDisabled?: boolean
  /** Previews and warnings, under the field. */
  children?: ReactNode
}

/** The target field, warnings and buttons of a Bucket rename or move. */
export function BucketTargetForm({
  schema,
  defaultTarget,
  targetLabel,
  targetDescription,
  submitLabel,
  pendingLabel,
  failureMessage,
  onSubmit,
  onCancel,
  submitDisabled = false,
  children,
}: BucketTargetFormProps) {
  const form = useZodForm(schema, {
    defaultValues: { target: defaultTarget },
  })

  const handleSubmit = async ({ destination }: { destination: string }) => {
    try {
      await onSubmit(destination)
    } catch (error) {
      notify.error(failureMessage, error)
    }
  }

  return (
    <Form form={form} onSubmit={handleSubmit} className='flex flex-col gap-4'>
      <FormInput
        control={form.control}
        name='target'
        label={targetLabel}
        description={targetDescription}
        inputClassName='font-mono text-xs'
        autoComplete='off'
        required
      />
      {children}
      <DialogFooter>
        <Button
          type='button'
          variant='outline'
          onClick={onCancel}
          disabled={form.formState.isSubmitting}
        >
          Cancel
        </Button>
        <FormSubmitButton pendingLabel={pendingLabel} disabled={submitDisabled}>
          {submitLabel}
        </FormSubmitButton>
      </DialogFooter>
    </Form>
  )
}
