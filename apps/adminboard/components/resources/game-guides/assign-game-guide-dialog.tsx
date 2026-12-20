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
  GAME_GUIDE_UPLOAD_PREFIX,
  assignGameGuideDefaults,
  assignGameGuideFormSchema,
} from '@/lib/game-guide'
import { notify } from '@/lib/notify'
import {
  GAME_GUIDE_SLOT_TITLES,
  type GameGuideSlot,
} from '@virtality/shared/types'
import { useAssignGameGuide } from '@virtality/react-query'
import { useEffect } from 'react'
import { GameGuideKeyField } from './game-guide-key-field'
import { GameGuideSlotField } from './game-guide-slot-field'
import { GameGuideVideoSource } from './game-guide-video-source'

/**
 * Add a video to a guide, or change one. With `slot` the guide is fixed
 * (Change video); without it staff choose from `freeSlots` (Add video).
 */
export function AssignGameGuideDialog({
  slot,
  freeSlots,
  open,
  onOpenChange,
}: {
  slot?: GameGuideSlot
  freeSlots: readonly GameGuideSlot[]
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { mutateAsync: assignGameGuide } = useAssignGameGuide()
  // With one free guide there is nothing to choose: preselect it.
  const initialSlot =
    slot ?? (freeSlots.length === 1 ? freeSlots[0] : undefined)
  const form = useZodForm(assignGameGuideFormSchema, {
    defaultValues: assignGameGuideDefaults(initialSlot),
  })
  const { reset } = form

  useEffect(() => {
    if (open) reset(assignGameGuideDefaults(initialSlot))
  }, [open, initialSlot, reset])

  const onSubmit = async (values: { slot: string; objectKey: string }) => {
    // The schema only accepts a known guide.
    const chosen = values.slot as GameGuideSlot
    try {
      await assignGameGuide({ slot: chosen, objectKey: values.objectKey })
      notify.success(`${GAME_GUIDE_SLOT_TITLES[chosen]} guide video saved`)
      onOpenChange(false)
    } catch (error) {
      notify.error('Failed to save the guide video', error)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-w-lg overflow-hidden'>
        <DialogHeader>
          <DialogTitle>
            {slot
              ? `Change the ${GAME_GUIDE_SLOT_TITLES[slot]} guide video`
              : 'Add a guide video'}
          </DialogTitle>
          <DialogDescription>
            Pick an existing MP4 from the Bucket or upload a new one under{' '}
            <span className='font-mono'>{GAME_GUIDE_UPLOAD_PREFIX}/</span>. The
            console plays it from its next page load.
          </DialogDescription>
        </DialogHeader>

        <Form
          form={form}
          onSubmit={onSubmit}
          className='flex min-w-0 flex-col gap-4'
        >
          {slot ? null : <GameGuideSlotField slots={freeSlots} />}
          <GameGuideVideoSource />
          <GameGuideKeyField />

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
