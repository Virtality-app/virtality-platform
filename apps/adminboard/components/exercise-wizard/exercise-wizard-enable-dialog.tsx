'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'

type ExerciseWizardEnableDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  displayName: string
  /** Promotes the draft. Rejects on failure. */
  onConfirm: () => Promise<void>
}

/** The confirmation step before an exercise goes live in the Console. */
export function ExerciseWizardEnableDialog({
  open,
  onOpenChange,
  displayName,
  onConfirm,
}: ExerciseWizardEnableDialogProps) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Enable in Console'
      description='Adds the exercise to the library every clinic sees in the Console. Its Unity names and exercise ids are fixed from now on.'
      target={{ name: displayName.trim() || 'Untitled exercise' }}
      confirmLabel='Enable in Console'
      irreversible
      failureMessage='Could not enable exercise.'
      onConfirm={onConfirm}
    />
  )
}
