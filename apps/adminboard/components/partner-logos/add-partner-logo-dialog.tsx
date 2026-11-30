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
import { Form, FormCheckbox } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { notify } from '@/lib/notify'
import { usePartnerLogos } from '@virtality/react-query'
import { ImageIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PartnerLogoDetailsFields } from './partner-logo-details-fields'
import { PartnerLogoImageField } from './partner-logo-image-field'
import { PartnerLogoUploadPanel } from './partner-logo-upload-panel'
import { useAddPartnerLogo } from './use-add-partner-logo'

type AddPartnerLogoDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

type SourceMode = 'pick' | 'upload'

export const AddPartnerLogoDialog = ({
  open,
  onOpenChange,
}: AddPartnerLogoDialogProps) => {
  const [sourceMode, setSourceMode] = useState<SourceMode>('pick')
  const [pickerOpen, setPickerOpen] = useState(false)
  const handleOpenChange = (next: boolean) => {
    if (!next) setSourceMode('pick')
    onOpenChange(next)
  }
  const addLogo = useAddPartnerLogo({ open, onOpenChange: handleOpenChange })
  const { form, queuePosition } = addLogo
  const { data: partnerLogos = [] } = usePartnerLogos()
  const assignedObjectKeys = useMemo(
    () => partnerLogos.map((logo) => logo.objectKey),
    [partnerLogos],
  )

  const handlePickConfirm = (objectKeys: string[]) => {
    addLogo.startQueue(objectKeys)
    notify.success(
      objectKeys.length === 1
        ? 'Image selected. Add alt text and save to assign.'
        : `${objectKeys.length} images selected. Assign each in turn.`,
    )
  }

  const handleUpload = async () => {
    if (await addLogo.upload()) setSourceMode('pick')
  }

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className='max-w-lg overflow-hidden'>
          <DialogHeader>
            <DialogTitle>Add partner logo</DialogTitle>
            <DialogDescription>
              Pick existing Bucket Objects or upload new images, set alt text,
              and choose whether each appears in the strategic or clinical list.
              Changes go live immediately.
            </DialogDescription>
          </DialogHeader>

          <Form
            form={form}
            onSubmit={addLogo.save}
            className='flex min-w-0 flex-col gap-4'
          >
            <Tabs
              value={sourceMode}
              onValueChange={(value) => setSourceMode(value as SourceMode)}
            >
              <TabsList className='grid w-full grid-cols-2'>
                <TabsTrigger value='pick'>Pick existing</TabsTrigger>
                <TabsTrigger value='upload'>Upload</TabsTrigger>
              </TabsList>
              <TabsContent value='pick'>
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => setPickerOpen(true)}
                >
                  <ImageIcon className='size-4' />
                  Select images
                </Button>
              </TabsContent>
              <TabsContent value='upload'>
                <PartnerLogoUploadPanel
                  targetPrefix={addLogo.uploadTargetPrefix}
                  isUploading={addLogo.isUploading}
                  onUpload={() => void handleUpload()}
                />
              </TabsContent>
            </Tabs>

            <PartnerLogoImageField
              footer={
                queuePosition ? (
                  <p className='text-muted-foreground text-xs'>
                    Assigning logo {queuePosition.current} of{' '}
                    {queuePosition.total}.
                  </p>
                ) : null
              }
            />
            <PartnerLogoDetailsFields />

            <DialogFooter className='flex-col gap-3 sm:flex-col sm:items-stretch'>
              <FormCheckbox
                control={form.control}
                name='addAnother'
                label='Add another'
                disabled={addLogo.hasQueuedLogos}
              />
              <div className='flex justify-end gap-2'>
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => handleOpenChange(false)}
                >
                  Cancel
                </Button>
                <FormSubmitButton pendingLabel='Saving…'>Save</FormSubmitButton>
              </div>
            </DialogFooter>
          </Form>
        </DialogContent>
      </Dialog>

      <BucketObjectPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        selectionMode='multiple'
        onConfirm={handlePickConfirm}
        disabledObjectKeys={assignedObjectKeys}
        disabledReason='Already in use'
      />
    </>
  )
}
