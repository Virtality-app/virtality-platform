'use client'

import { LucideIconPicker } from '@/components/highlight-cards/lucide-icon-picker'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Form, FormField, FormInput, FormTextarea } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import { useZodForm } from '@/components/ui/use-zod-form'
import {
  EMPTY_HIGHLIGHT_CARD,
  highlightCardFormSchema,
} from '@/lib/highlight-card-form'
import { notify } from '@/lib/notify'
import {
  useCreateHighlightCard,
  useUpdateHighlightCard,
} from '@virtality/react-query'
import {
  HIGHLIGHT_CARD_BODY_MAX_LENGTH,
  HIGHLIGHT_CARD_TITLE_MAX_LENGTH,
  type HighlightCardCollection,
  type HighlightCardListItem,
} from '@virtality/shared/types'
import { useEffect } from 'react'
import { useWatch } from 'react-hook-form'
import type { z } from 'zod/v4'

export type HighlightCardDialogMode = 'create' | 'edit' | null

type HighlightCardFormDialogProps = {
  collection: HighlightCardCollection
  card: HighlightCardListItem | null
  mode: HighlightCardDialogMode
  onClose: () => void
}

export function HighlightCardFormDialog({
  collection,
  card,
  mode,
  onClose,
}: HighlightCardFormDialogProps) {
  const { mutateAsync: createHighlightCard } = useCreateHighlightCard()
  const { mutateAsync: updateHighlightCard } = useUpdateHighlightCard()
  const form = useZodForm(highlightCardFormSchema, {
    defaultValues: EMPTY_HIGHLIGHT_CARD,
  })
  const [title, body] = useWatch({
    control: form.control,
    name: ['title', 'body'],
  })
  const open = mode !== null
  const editing = mode === 'edit' && card !== null

  useEffect(() => {
    if (!open) return
    form.reset(
      mode === 'edit' && card
        ? { title: card.title, body: card.body, iconName: card.iconName }
        : EMPTY_HIGHLIGHT_CARD,
    )
  }, [card, mode, open, form])

  const onSubmit = async (values: z.output<typeof highlightCardFormSchema>) => {
    try {
      if (editing) {
        await updateHighlightCard({ id: card.id, ...values })
        notify.success('Highlight card updated')
      } else {
        await createHighlightCard({ collection, ...values })
        notify.success('Highlight card added')
      }
      onClose()
    } catch (error) {
      notify.error(
        editing
          ? 'Failed to update highlight card'
          : 'Failed to add highlight card',
        error,
      )
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose()
      }}
    >
      <DialogContent className='flex max-h-[90vh] flex-col overflow-hidden sm:max-w-lg'>
        <DialogHeader className='shrink-0'>
          <DialogTitle>
            {mode === 'create' ? 'Add highlight card' : 'Edit highlight card'}
          </DialogTitle>
          <DialogDescription>Changes go live immediately.</DialogDescription>
        </DialogHeader>

        <Form
          form={form}
          onSubmit={onSubmit}
          className='flex min-h-0 flex-1 flex-col gap-4'
        >
          <div className='min-h-0 min-w-0 flex-1 space-y-4 overflow-y-auto py-2'>
            <FormInput
              control={form.control}
              name='title'
              label='Title'
              description={`${title.length}/${HIGHLIGHT_CARD_TITLE_MAX_LENGTH}`}
              maxLength={HIGHLIGHT_CARD_TITLE_MAX_LENGTH}
              placeholder='Card title'
              required
            />
            <FormTextarea
              control={form.control}
              name='body'
              label='Body'
              description={`${body.length}/${HIGHLIGHT_CARD_BODY_MAX_LENGTH}`}
              maxLength={HIGHLIGHT_CARD_BODY_MAX_LENGTH}
              rows={4}
              placeholder='Card body copy'
              required
            />
            <FormField
              control={form.control}
              name='iconName'
              label='Icon'
              className='min-w-0'
              required
            >
              {(field) => (
                <LucideIconPicker
                  id={field.id}
                  value={field.value}
                  disabled={field.disabled}
                  onChange={field.onChange}
                />
              )}
            </FormField>
          </div>

          <DialogFooter className='shrink-0 gap-2 sm:justify-end'>
            <Button type='button' variant='outline' onClick={onClose}>
              Cancel
            </Button>
            <FormSubmitButton pendingLabel='Saving…'>Save</FormSubmitButton>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
