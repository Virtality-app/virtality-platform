'use client'

import { BucketObjectPickerDialog } from '@/components/email/bucket-object-picker-dialog'
import { Button } from '@/components/ui/button'
import { FormFileInput } from '@/components/ui/form'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  GAME_GUIDE_UPLOAD_PREFIX,
  type AssignGameGuideFormValues,
} from '@/lib/game-guide'
import { notify } from '@/lib/notify'
import { cn } from '@/lib/utils'
import { useUploadBucketObjects } from '@virtality/react-query'
import { Spinner } from '@virtality/ui/components/spinner'
import { Film, Upload } from 'lucide-react'
import { useState } from 'react'
import { useFormContext } from 'react-hook-form'

type SourceMode = 'pick' | 'upload'

/**
 * Where the guide's video comes from: an MP4 already in the Bucket, or one
 * uploaded under `guides/`. Either way it fills the form's `objectKey`.
 */
export function GameGuideVideoSource() {
  const form = useFormContext<AssignGameGuideFormValues>()
  const [sourceMode, setSourceMode] = useState<SourceMode>('pick')
  const [pickerOpen, setPickerOpen] = useState(false)
  const uploadMutation = useUploadBucketObjects()

  const chooseVideo = (objectKey: string) =>
    form.setValue('objectKey', objectKey, {
      shouldDirty: true,
      shouldValidate: true,
    })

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

      <BucketObjectPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onSelect={chooseVideo}
        objectKind='mp4'
      />
    </>
  )
}
