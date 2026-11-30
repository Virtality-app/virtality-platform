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
import { Form, FormInput } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import { useZodForm } from '@/components/ui/use-zod-form'
import { libraryCouponNameFormSchema } from '@/lib/library-coupon-name-form'
import { notify } from '@/lib/notify'
import { useUpdateLibraryCouponName } from '@virtality/react-query'
import type { CouponLibraryRecord } from '@virtality/shared/utils'
import { useEffect } from 'react'

type EditLibraryCouponNameDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  coupon: CouponLibraryRecord
}

export function EditLibraryCouponNameDialog({
  open,
  onOpenChange,
  coupon,
}: EditLibraryCouponNameDialogProps) {
  const { mutateAsync: updateName } = useUpdateLibraryCouponName()
  const form = useZodForm(libraryCouponNameFormSchema, {
    defaultValues: { name: coupon.name ?? '' },
  })

  useEffect(() => {
    if (open) form.reset({ name: coupon.name ?? '' })
  }, [open, coupon.name, form])

  const onSubmit = async ({ name }: { name: string }) => {
    try {
      await updateName({ id: coupon.id, name })
      notify.success(`Coupon renamed to ${name}`)
      onOpenChange(false)
    } catch (error) {
      notify.error('Failed to update Coupon name', error)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <Form form={form} onSubmit={onSubmit}>
          <DialogHeader>
            <DialogTitle>Edit Coupon name</DialogTitle>
            <DialogDescription>
              Only the name can change after create. Discount and duration stay
              fixed.
            </DialogDescription>
          </DialogHeader>
          <div className='grid gap-4 py-4'>
            <FormInput
              control={form.control}
              name='name'
              label='Name'
              maxLength={40}
              required
            />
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
            <FormSubmitButton pendingLabel='Saving…'>Save</FormSubmitButton>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
