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
import {
  ADD_GAME_GUIDE_DEFAULTS,
  addGameGuideFormSchema,
} from '@/lib/game-guide'
import { gameErrorCode } from '@/lib/game-errors'
import { notify } from '@/lib/notify'
import { useCreateGameGuide } from '@virtality/react-query'
import { useEffect } from 'react'
import { GameGuideVideoFields } from './game-guide-video-fields'

/** Add video: a new guide with a name, a Guide ID and its MP4. */
export function AddGameGuideDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { mutateAsync: createGameGuide } = useCreateGameGuide()
  const form = useZodForm(addGameGuideFormSchema, {
    defaultValues: ADD_GAME_GUIDE_DEFAULTS,
  })
  const { reset } = form

  useEffect(() => {
    if (open) reset(ADD_GAME_GUIDE_DEFAULTS)
  }, [open, reset])

  const onSubmit = async (values: {
    title: string
    guideKey: string
    objectKey: string
  }) => {
    try {
      await createGameGuide({
        title: values.title,
        guideKey: values.guideKey,
        objectKey: values.objectKey,
      })
      notify.success(`${values.title} guide added`)
      onOpenChange(false)
    } catch (error) {
      if (gameErrorCode(error) === 'GUIDE_ID_TAKEN') {
        form.setError('guideKey', {
          message: 'Another guide already has this Guide ID.',
        })
        return
      }
      notify.error('Failed to add the guide', error)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-w-lg overflow-hidden'>
        <DialogHeader>
          <DialogTitle>Add a guide video</DialogTitle>
          <DialogDescription>
            The console plays a guide by its Guide ID. Add the video first, then
            the code that asks for this ID.
          </DialogDescription>
        </DialogHeader>

        <Form
          form={form}
          onSubmit={onSubmit}
          className='flex min-w-0 flex-col gap-4'
        >
          <FormInput
            control={form.control}
            name='title'
            label='Name'
            placeholder='Room scan'
            required
          />
          <FormInput
            control={form.control}
            name='guideKey'
            label='Guide ID'
            description='What the code asks for, like roomScan. It cannot change later.'
            placeholder='roomScan'
            inputClassName='font-mono'
            autoComplete='off'
            required
          />
          <GameGuideVideoFields />

          <DialogFooter className='flex justify-end gap-2'>
            <Button
              type='button'
              variant='outline'
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <FormSubmitButton pendingLabel='Adding…'>
              Add guide
            </FormSubmitButton>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
