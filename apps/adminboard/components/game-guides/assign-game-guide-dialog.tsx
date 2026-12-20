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
import {
  ASSIGN_GAME_GUIDE_DEFAULTS,
  GAME_GUIDE_UPLOAD_PREFIX,
  assignGameGuideFormSchema,
} from '@/lib/game-guide'
import { notify } from '@/lib/notify'
import { cn } from '@/lib/utils'
import type { GameGuideSlot } from '@virtality/shared/types'
import {
  useAssignGameGuide,
  useUploadBucketObjects,
} from '@virtality/react-query'
import { Spinner } from '@virtality/ui/components/spinner'
import { Film, Upload } from 'lucide-react'
import { useState } from 'react'
import { GameGuideKeyField } from './game-guide-key-field'

type SourceMode = 'pick' | 'upload'

/**
 * Choose a slot's video: pick an MP4 already in the Bucket, or upload one
 * under `guides/` and then save.
 */
export function AssignGameGuideDialog({
  slot,
  title,
  open,
  onOpenChange,
}: {
  slot: GameGuideSlot
  title: string
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [sourceMode, setSourceMode] = useState<SourceMode>('pick')
  const [pickerOpen, setPickerOpen] = useState(false)
  const { mutateAsync: assignGameGuide } = useAssignGameGuide()
  const uploadMutation = useUploadBucketObjects()
  const form = useZodForm(assignGameGuideFormSchema, {
    defaultValues: ASSIGN_GAME_GUIDE_DEFAULTS,
  })

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      form.reset(ASSIGN_GAME_GUIDE_DEFAULTS)
      setSourceMode('pick')
      uploadMutation.reset()
    }
    onOpenChange(next)
  }

  const chooseVideo = (objectKey: string) =>
    form.setValue('objectKey', objectKey, {
      shouldDirty: true,
      shouldValidate: true,
    })

  const onSubmit = async ({ objectKey }: { objectKey: string }) => {
    try {
      await assignGameGuide({ slot, objectKey })
      notify.success(`${title} guide video saved`)
      handleOpenChange(false)
    } catch (error) {
      notify.error('Failed to save the guide video', error)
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
        targetPrefix: GAME_GUIDE_UPLOAD_PREFIX,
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
      notify.success('Video uploaded. Save to use it for this guide.')
    } catch (error) {
      notify.error('Upload failed', error)
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className='max-w-lg overflow-hidden'>
          <DialogHeader>
            <DialogTitle>{title} guide video</DialogTitle>
            <DialogDescription>
              Pick an existing MP4 from the Bucket or upload a new one under{' '}
              <span className='font-mono'>{GAME_GUIDE_UPLOAD_PREFIX}/</span>.
              The console plays it from its next page load.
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

            <GameGuideKeyField />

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
