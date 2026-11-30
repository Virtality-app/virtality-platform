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
import { Form, FormFileInput } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useZodForm } from '@/components/ui/use-zod-form'
import { notify } from '@/lib/notify'
import { PROMO_VIDEO_UPLOAD_PREFIX } from '@/lib/promo-video'
import {
  ASSIGN_PROMO_VIDEO_DEFAULTS,
  assignPromoVideoFormSchema,
} from '@/lib/promo-video-form'
import {
  useAssignPromoVideo,
  useUploadBucketObjects,
} from '@virtality/react-query'
import { Spinner } from '@virtality/ui/components/spinner'
import { cn } from '@/lib/utils'
import { Film, Upload } from 'lucide-react'
import { useEffect, useState } from 'react'
import { PromoVideoKeyField } from './promo-video-key-field'

type AssignPromoVideoDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

type SourceMode = 'pick' | 'upload'

export const AssignPromoVideoDialog = ({
  open,
  onOpenChange,
}: AssignPromoVideoDialogProps) => {
  const [sourceMode, setSourceMode] = useState<SourceMode>('pick')
  const [pickerOpen, setPickerOpen] = useState(false)
  const { mutateAsync: assignPromoVideo } = useAssignPromoVideo()
  const uploadMutation = useUploadBucketObjects()
  const form = useZodForm(assignPromoVideoFormSchema, {
    defaultValues: ASSIGN_PROMO_VIDEO_DEFAULTS,
  })

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      form.reset(ASSIGN_PROMO_VIDEO_DEFAULTS)
      setSourceMode('pick')
      uploadMutation.reset()
    }
    onOpenChange(next)
  }

  useEffect(() => {
    if (!open) form.reset(ASSIGN_PROMO_VIDEO_DEFAULTS)
  }, [open, form])

  const chooseVideo = (objectKey: string) =>
    form.setValue('objectKey', objectKey, {
      shouldDirty: true,
      shouldValidate: true,
    })

  const onSubmit = async ({ objectKey }: { objectKey: string }) => {
    try {
      await assignPromoVideo({ objectKey })
      notify.success('Promo video assigned')
      handleOpenChange(false)
    } catch (error) {
      notify.error('Failed to assign promo video', error)
    }
  }

  const handleUpload = async () => {
    const file = form.getValues('file')
    if (!file) {
      form.setError('file', { message: 'Choose an MP4 file' })
      return
    }

    try {
      const outcome = await uploadMutation.mutateAsync({
        targetPrefix: PROMO_VIDEO_UPLOAD_PREFIX,
        files: [file],
      })
      const uploaded = outcome.uploads[0]
      if (!uploaded) {
        notify.error('Upload failed', outcome.failures[0]?.error)
        return
      }

      chooseVideo(uploaded.objectKey)
      form.setValue('file', undefined)
      setSourceMode('pick')
      notify.success('Video uploaded. Save to assign it to the landing page.')
    } catch (error) {
      notify.error('Upload failed', error)
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className='max-w-lg overflow-hidden'>
          <DialogHeader>
            <DialogTitle>Assign promo video</DialogTitle>
            <DialogDescription>
              Pick an existing MP4 from the bucket or upload a new one under{' '}
              <span className='font-mono'>{PROMO_VIDEO_UPLOAD_PREFIX}/</span>.
              Changes go live immediately on the landing page.
            </DialogDescription>
          </DialogHeader>

          <Form
            form={form}
            onSubmit={onSubmit}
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
                  <Film className='size-4' />
                  Select MP4
                </Button>
              </TabsContent>
              <TabsContent value='upload' className='flex flex-col gap-3'>
                <FormFileInput
                  control={form.control}
                  name='file'
                  label='MP4 video'
                  accept='video/mp4,.mp4'
                  className={cn(uploadMutation.isPending && 'opacity-60')}
                />
                <Button
                  type='button'
                  variant='outline'
                  disabled={uploadMutation.isPending}
                  onClick={() => void handleUpload()}
                >
                  {uploadMutation.isPending ? (
                    <Spinner />
                  ) : (
                    <Upload className='size-4' />
                  )}
                  Upload
                </Button>
              </TabsContent>
            </Tabs>

            <PromoVideoKeyField />

            <DialogFooter className='flex justify-end gap-2'>
              <Button
                type='button'
                variant='outline'
                onClick={() => handleOpenChange(false)}
              >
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
        onSelect={chooseVideo}
        objectKind='mp4'
      />
    </>
  )
}
