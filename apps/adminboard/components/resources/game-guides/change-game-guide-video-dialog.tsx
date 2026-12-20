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
import { Form } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import { useZodForm } from '@/components/ui/use-zod-form'
import {
  CHANGE_GAME_GUIDE_VIDEO_DEFAULTS,
  changeGameGuideVideoFormSchema,
} from '@/lib/game-guide'
import { notify } from '@/lib/notify'
import type { GameGuideItem } from '@virtality/shared/types'
import { useChangeGameGuideVideo } from '@virtality/react-query'
import { useEffect } from 'react'
import { GameGuideVideoFields } from './game-guide-video-fields'

/** Change video: another MP4 for a guide, which keeps its Guide ID. */
export function ChangeGameGuideVideoDialog({
  guide,
  open,
  onOpenChange,
}: {
  guide: GameGuideItem
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { mutateAsync: changeVideo } = useChangeGameGuideVideo()
  const form = useZodForm(changeGameGuideVideoFormSchema, {
    defaultValues: CHANGE_GAME_GUIDE_VIDEO_DEFAULTS,
  })
  const { reset } = form

  useEffect(() => {
    if (open) reset(CHANGE_GAME_GUIDE_VIDEO_DEFAULTS)
  }, [open, reset])

  const onSubmit = async ({ objectKey }: { objectKey: string }) => {
    try {
      await changeVideo({ guideKey: guide.guideKey, objectKey })
      notify.success(`${guide.title} guide video changed`)
      onOpenChange(false)
    } catch (error) {
      notify.error('Failed to change the guide video', error)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-w-lg overflow-hidden'>
        <DialogHeader>
          <DialogTitle>Change the {guide.title} guide video</DialogTitle>
          <DialogDescription>
            The console plays the new video from its next page load.
          </DialogDescription>
        </DialogHeader>

        <Form
          form={form}
          onSubmit={onSubmit}
          className='flex min-w-0 flex-col gap-4'
        >
          <GameGuideVideoFields />

          <DialogFooter className='flex justify-end gap-2'>
            <Button
              type='button'
              variant='outline'
              onClick={() => onOpenChange(false)}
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
