'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { ADMIN_EMAIL_DRAFT_ARCHIVE_DIALOG_COPY } from '@/lib/admin-email-draft-actions'

type AdminEmailDraftArchiveDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  subject: string
  /** Archives the draft. Rejects on failure. */
  onConfirm: () => Promise<void>
}

export const AdminEmailDraftArchiveDialog = ({
  open,
  onOpenChange,
  subject,
  onConfirm,
}: AdminEmailDraftArchiveDialogProps) => (
  <ConfirmDialog
    open={open}
    onOpenChange={onOpenChange}
    title={ADMIN_EMAIL_DRAFT_ARCHIVE_DIALOG_COPY.title}
    description={ADMIN_EMAIL_DRAFT_ARCHIVE_DIALOG_COPY.description}
    target={{ name: subject || '(no subject)' }}
    confirmLabel={ADMIN_EMAIL_DRAFT_ARCHIVE_DIALOG_COPY.confirmLabel}
    destructive
    failureMessage='Failed to archive draft'
    onConfirm={onConfirm}
  />
)
