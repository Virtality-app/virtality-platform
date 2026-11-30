'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@virtality/ui/components/input'
import { FinalSendSummary } from './final-send-summary'
import type { DraftAttachment } from './use-admin-email-draft-actions'

export type FinalSendBreakdown = {
  explicitCount: number
  audienceCount: number
  audienceName: string | null
  overlapCount: number
  suppressedCount: number
  totalCount: number
}

type FinalSendDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  subject: string
  topicLabel: string
  /** Resolved at open time; null while resolving. */
  breakdown: FinalSendBreakdown | null
  attachments: DraftAttachment[]
  confirmedSubject: string
  onConfirmedSubjectChange: (value: string) => void
  /** Sends the email. Rejects on failure. */
  onConfirm: () => Promise<void>
}

export const FinalSendDialog = ({
  open,
  onOpenChange,
  subject,
  topicLabel,
  breakdown,
  attachments,
  confirmedSubject,
  onConfirmedSubjectChange,
  onConfirm,
}: FinalSendDialogProps) => {
  const subjectMatches = confirmedSubject === subject
  const recipientCount = breakdown?.totalCount ?? 0
  const canConfirm = subjectMatches && breakdown !== null && recipientCount > 0

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Confirm final send'
      description='Sends the email to every recipient below, now. Check the subject and recipient count first.'
      confirmLabel={
        breakdown
          ? `Send to ${recipientCount} recipient${recipientCount === 1 ? '' : 's'}`
          : 'Send now'
      }
      irreversible
      confirmDisabled={!canConfirm}
      failureMessage='Failed to send email'
      onConfirm={onConfirm}
    >
      <FinalSendSummary
        subject={subject}
        topicLabel={topicLabel}
        breakdown={breakdown}
        attachments={attachments}
      />
      <Field>
        <FieldLabel htmlFor='final-send-confirm-subject' required>
          Re-type the subject to confirm
        </FieldLabel>
        <Input
          id='final-send-confirm-subject'
          value={confirmedSubject}
          onChange={(event) => onConfirmedSubjectChange(event.target.value)}
          placeholder={subject}
          aria-invalid={!subjectMatches && confirmedSubject.length > 0}
          autoComplete='off'
        />
        <FieldError>
          {!subjectMatches && confirmedSubject.length > 0
            ? 'Subject must match exactly.'
            : null}
        </FieldError>
      </Field>
    </ConfirmDialog>
  )
}
