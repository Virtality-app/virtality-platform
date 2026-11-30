'use client'

import { Badge } from '@virtality/ui/components/badge'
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
import type { TranslationTableRow } from '@/lib/translation-rows'
import { TranslationField } from '@/components/translations/translation-field'
import { useTranslationEditForm } from '@/components/translations/use-translation-edit-form'

type TranslationEditDialogProps = {
  row: TranslationTableRow
  open: boolean
  onOpenChange: (open: boolean) => void
}

function greekHint(status: TranslationTableRow['status']) {
  switch (status) {
    case 'needs-review':
      return 'Agent draft. Save keeps it as written.'
    case 'outdated':
      return 'The English changed after this was translated.'
    default:
      return undefined
  }
}

function TranslationEditForm({
  row,
  onDone,
}: {
  row: TranslationTableRow
  onDone: () => void
}) {
  const editor = useTranslationEditForm(row, onDone)
  const { isValid, isSubmitting } = editor.form.formState
  const showDraftHint =
    row.status === 'outdated' &&
    row.greekDraft !== null &&
    row.greekDraft !== row.greek

  return (
    <Form form={editor.form} onSubmit={editor.save}>
      <div className='space-y-4'>
        <p className='text-muted-foreground text-xs'>
          Repo default:{' '}
          <span className='text-foreground'>{row.defaultEnglish}</span>
        </p>
        <div className='space-y-1.5'>
          <TranslationField name='english' label='English' />
          {row.englishOverridden && (
            <div className='flex items-center gap-2'>
              <Badge variant='secondary'>Overridden</Badge>
              <Button
                type='button'
                variant='ghost'
                size='sm'
                disabled={editor.isResetting || isSubmitting}
                onClick={() => void editor.resetEnglish()}
              >
                Reset to default
              </Button>
            </div>
          )}
        </div>
        <TranslationField
          name='greek'
          label='Greek'
          hint={greekHint(row.status)}
        />
        {showDraftHint && (
          <p className='text-muted-foreground text-xs'>
            Latest Greek draft:{' '}
            <span className='text-foreground'>{row.greekDraft}</span>
          </p>
        )}
      </div>
      <DialogFooter>
        <FormSubmitButton
          disabled={!editor.changed || !isValid || editor.isResetting}
          pendingLabel='Saving…'
        >
          {row.status === 'needs-review' ? 'Approve' : 'Save'}
        </FormSubmitButton>
      </DialogFooter>
    </Form>
  )
}

export function TranslationEditDialog({
  row,
  open,
  onOpenChange,
}: TranslationEditDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit translation</DialogTitle>
          <DialogDescription>
            {row.namespace} · {row.key}
          </DialogDescription>
        </DialogHeader>
        {open && (
          <TranslationEditForm row={row} onDone={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  )
}
