'use client'

import { BucketObjectPickerDialog } from '@/components/email/bucket-object-picker-dialog'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Form } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import { useZodForm } from '@/components/ui/use-zod-form'
import { notify } from '@/lib/notify'
import { partnerLogoFormSchema } from '@/lib/partner-logo-form'
import { DEFAULT_PARTNER_LOGO_CATEGORY } from '@/lib/partner-logos'
import { useUpdatePartnerLogo } from '@virtality/react-query'
import type { PartnerLogoListItem } from '@virtality/shared/types'
import { ImageIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { z } from 'zod/v4'
import { PartnerLogoDetailsFields } from './partner-logo-details-fields'
import { PartnerLogoImageField } from './partner-logo-image-field'

type EditPartnerLogoDialogProps = {
  logo: PartnerLogoListItem | null
  onClose: () => void
}

const EMPTY_LOGO = {
  objectKey: '',
  alt: '',
  category: DEFAULT_PARTNER_LOGO_CATEGORY,
}

export const EditPartnerLogoDialog = ({
  logo,
  onClose,
}: EditPartnerLogoDialogProps) => {
  const [pickerOpen, setPickerOpen] = useState(false)
  const { mutateAsync: updatePartnerLogo } = useUpdatePartnerLogo()
  const form = useZodForm(partnerLogoFormSchema, { defaultValues: EMPTY_LOGO })

  useEffect(() => {
    if (!logo) return
    form.reset({
      objectKey: logo.objectKey,
      alt: logo.alt,
      category: logo.category,
    })
    setPickerOpen(false)
  }, [logo, form])

  const onSubmit = async (values: z.output<typeof partnerLogoFormSchema>) => {
    if (!logo) return
    try {
      await updatePartnerLogo({ id: logo.id, ...values })
      notify.success('Partner logo updated')
      onClose()
    } catch (error) {
      notify.error('Failed to update partner logo', error)
    }
  }

  return (
    <>
      <Dialog
        open={logo !== null}
        onOpenChange={(open) => {
          if (!open) onClose()
        }}
      >
        <DialogContent className='max-w-lg overflow-hidden'>
          <DialogHeader>
            <DialogTitle>Edit partner logo</DialogTitle>
            <DialogDescription>
              Change the Bucket Object, alt text, or category. Category changes
              move the logo to the end of the destination list. Changes go live
              immediately.
            </DialogDescription>
          </DialogHeader>

          <Form
            form={form}
            onSubmit={onSubmit}
            className='flex min-w-0 flex-col gap-4'
          >
            <Button
              type='button'
              variant='outline'
              className='w-fit'
              onClick={() => setPickerOpen(true)}
            >
              <ImageIcon className='size-4' />
              Change image
            </Button>
            <PartnerLogoImageField />
            <PartnerLogoDetailsFields />

            <DialogFooter className='gap-2 sm:justify-end'>
              <Button type='button' variant='outline' onClick={onClose}>
                Cancel
              </Button>
              <FormSubmitButton pendingLabel='Saving…'>Save</FormSubmitButton>
            </DialogFooter>
          </Form>
        </DialogContent>
      </Dialog>

      <BucketObjectPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onSelect={(objectKey) =>
          form.setValue('objectKey', objectKey, {
            shouldDirty: true,
            shouldValidate: true,
          })
        }
      />
    </>
  )
}
