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
import { Form, FormSelect } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import { SelectItem } from '@/components/ui/select'
import { useZodForm } from '@/components/ui/use-zod-form'
import { notify } from '@/lib/notify'
import { notifyPromotionCodeFormSchema } from '@/lib/promotion-code-form'
import { useNotifyPromotionCodeInApp, useUsers } from '@virtality/react-query'
import type { PromotionCodeRecord } from '@virtality/shared/utils'
import { useEffect } from 'react'

type NotifyPromotionCodeDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  promotionCode: PromotionCodeRecord
}

export function NotifyPromotionCodeDialog({
  open,
  onOpenChange,
  promotionCode,
}: NotifyPromotionCodeDialogProps) {
  const { data, isPending: usersPending } = useUsers()
  const users = data?.data?.users ?? []
  const { mutateAsync: notifyInApp } = useNotifyPromotionCodeInApp()
  const form = useZodForm(notifyPromotionCodeFormSchema, {
    defaultValues: { userId: '' },
  })

  useEffect(() => {
    if (!open) form.reset({ userId: '' })
  }, [open, form])

  const onSubmit = async ({ userId }: { userId: string }) => {
    try {
      await notifyInApp({ promotionCodeId: promotionCode.id, userId })
      notify.success('Promotion Code Delivery upserted')
      onOpenChange(false)
    } catch (error) {
      notify.error('Failed to upsert Promotion Code Delivery', error)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <Form form={form} onSubmit={onSubmit}>
          <DialogHeader>
            <DialogTitle>In-app notify</DialogTitle>
            <DialogDescription>
              Upserts an open Promotion Code Delivery for{' '}
              <span className='font-mono'>{promotionCode.code}</span>. Console
              chrome for that delivery is out of scope here.
            </DialogDescription>
          </DialogHeader>
          <div className='grid gap-4 py-4'>
            <FormSelect
              control={form.control}
              name='userId'
              label='Console user'
              placeholder={usersPending ? 'Loading users…' : 'Select a user'}
              disabled={usersPending || !promotionCode.active}
              triggerClassName='w-full'
              required
            >
              {users.map((user) => (
                <SelectItem key={user.id} value={user.id}>
                  {user.email} ({user.name})
                </SelectItem>
              ))}
            </FormSelect>
          </div>
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              onClick={() => onOpenChange(false)}
              disabled={form.formState.isSubmitting}
            >
              Cancel
            </Button>
            <FormSubmitButton
              disabled={!promotionCode.active}
              pendingLabel='Saving…'
            >
              Notify
            </FormSubmitButton>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
