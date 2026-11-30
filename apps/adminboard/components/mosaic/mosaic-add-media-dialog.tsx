'use client'

import { MosaicMediaPickerDialog } from '@/components/mosaic/mosaic-media-picker-dialog'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { MosaicTrayItem } from '@/lib/mosaic-editor'
import { ImageIcon } from 'lucide-react'
import { useState } from 'react'
import { useWatch } from 'react-hook-form'
import { MosaicAddMediaUploadPanel } from './mosaic-add-media-upload-panel'
import { MosaicPendingMediaList } from './mosaic-pending-media-list'
import { useMosaicAddMedia } from './use-mosaic-add-media'

type MosaicAddMediaDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onAddToTray: (items: MosaicTrayItem[]) => void
}

type SourceMode = 'pick' | 'upload'

export const MosaicAddMediaDialog = ({
  open,
  onOpenChange,
  onAddToTray,
}: MosaicAddMediaDialogProps) => {
  const [sourceMode, setSourceMode] = useState<SourceMode>('pick')
  const [pickerOpen, setPickerOpen] = useState(false)

  const handleOpenChange = (next: boolean) => {
    if (!next) setSourceMode('pick')
    onOpenChange(next)
  }

  const addMedia = useMosaicAddMedia({
    open,
    onAdded: (items) => {
      onAddToTray(items)
      handleOpenChange(false)
    },
  })
  const { form } = addMedia
  const itemCount = useWatch({ control: form.control, name: 'items' }).length

  const handleUpload = async () => {
    if (await addMedia.upload()) setSourceMode('pick')
  }

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className='max-w-lg overflow-hidden'>
          <DialogHeader>
            <DialogTitle>Add media to tray</DialogTitle>
            <DialogDescription>
              Pick existing Bucket Objects or upload media into a folder you
              choose, then add them to the staging tray with required alt text.
            </DialogDescription>
          </DialogHeader>

          <Form
            form={form}
            onSubmit={addMedia.addToTray}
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
                  {itemCount > 0 ? 'Change media' : 'Select media'}
                </Button>
              </TabsContent>
              <TabsContent value='upload'>
                <MosaicAddMediaUploadPanel
                  isUploading={addMedia.isUploading}
                  onUpload={() => void handleUpload()}
                />
              </TabsContent>
            </Tabs>

            <MosaicPendingMediaList />

            <DialogFooter>
              <Button
                type='button'
                variant='outline'
                onClick={() => handleOpenChange(false)}
              >
                Cancel
              </Button>
              <FormSubmitButton>
                {itemCount > 1 ? `Add ${itemCount} to tray` : 'Add to tray'}
              </FormSubmitButton>
            </DialogFooter>
          </Form>
        </DialogContent>
      </Dialog>

      <MosaicMediaPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        selectionMode='multiple'
        onConfirm={addMedia.pick}
      />
    </>
  )
}
