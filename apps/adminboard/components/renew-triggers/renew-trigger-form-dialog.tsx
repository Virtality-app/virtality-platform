'use client'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Form, FormInput, FormSwitch } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import { useZodForm } from '@/components/ui/use-zod-form'
import { notify } from '@/lib/notify'
import {
  NEW_RENEW_TRIGGER,
  renewTriggerFormSchema,
} from '@/lib/renew-trigger-form'
import {
  useCreateRenewTrigger,
  useUpdateRenewTrigger,
} from '@virtality/react-query'
import type {
  RenewTriggerChannel,
  RenewTriggerListItem,
} from '@virtality/shared/types'
import { useEffect } from 'react'
import type { z } from 'zod/v4'

export type RenewTriggerDialogMode = 'create' | 'edit' | null

type RenewTriggerFormDialogProps = {
  channel: RenewTriggerChannel
  trigger: RenewTriggerListItem | null
  mode: RenewTriggerDialogMode
  onClose: () => void
}

export function RenewTriggerFormDialog({
  channel,
  trigger,
  mode,
  onClose,
}: RenewTriggerFormDialogProps) {
  const { mutateAsync: createRenewTrigger } = useCreateRenewTrigger()
  const { mutateAsync: updateRenewTrigger } = useUpdateRenewTrigger()
  const form = useZodForm(renewTriggerFormSchema, {
    defaultValues: NEW_RENEW_TRIGGER,
  })
  const open = mode !== null
  const editing = mode === 'edit' && trigger !== null

  useEffect(() => {
    if (!open) return
    form.reset(
      mode === 'edit' && trigger
        ? { daysBefore: String(trigger.daysBefore), active: trigger.active }
        : NEW_RENEW_TRIGGER,
    )
  }, [mode, open, trigger, form])

  const onSubmit = async (values: z.output<typeof renewTriggerFormSchema>) => {
    try {
      if (editing) {
        await updateRenewTrigger({ id: trigger.id, ...values })
        notify.success('Renew trigger updated')
      } else {
        await createRenewTrigger({ channel, ...values })
        notify.success('Renew trigger added')
      }
      onClose()
    } catch (error) {
      notify.error(
        editing
          ? 'Failed to update renew trigger'
          : 'Failed to add renew trigger',
        error,
      )
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose()
      }}
    >
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>
            {editing ? 'Edit renew trigger' : 'Add renew trigger'}
          </DialogTitle>
          <DialogDescription>
            Set how many days before Entitlement Clock end this channel fires.
          </DialogDescription>
        </DialogHeader>

        <Form form={form} onSubmit={onSubmit} className='flex flex-col gap-4'>
          <FormInput
            control={form.control}
            name='daysBefore'
            label='Days before'
            inputMode='numeric'
            required
          />
          <FormSwitch control={form.control} name='active' label='Active' />
          <DialogFooter>
            <Button type='button' variant='outline' onClick={onClose}>
              Cancel
            </Button>
            <FormSubmitButton pendingLabel='Saving…'>
              {editing ? 'Save' : 'Add'}
            </FormSubmitButton>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
