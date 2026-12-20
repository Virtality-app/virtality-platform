import { formatRecipientsForInput } from '@/lib/admin-email-recipients'
import {
  useAdminEmailDraftRecipients,
  useArchiveAdminEmailDraft,
  useCloneAdminEmailDraft,
  useFinalSendAdminEmailDraft,
  useRestoreAdminEmailDraft,
  useTestSendAdminEmailDraft,
  useUpdateAdminEmailDraft,
} from '@virtality/react-query'
import type { AdminEmailTopic, EmailBodyBlock } from '@virtality/shared/types'
import { useState } from 'react'
import { notify } from '@/lib/notify'
import type { FinalSendBreakdown } from './final-send-dialog'

export type DraftAttachment = {
  id: string
  filename: string
  contentType: string
  size: number
  url: string
}

export type DraftWorkspaceData = {
  id: string
  subject: string
  previewText: string | null
  bodyBlocks: EmailBodyBlock[]
  recipients: string[]
  topic: AdminEmailTopic
  audienceId: string | null
  isFinalSent: boolean
  updatedAt: string | Date
  sendReadiness: {
    ready: boolean
    reasons: string[]
  }
  attachments: DraftAttachment[]
}

export type DraftFormState = {
  subject: string
  previewText: string
  bodyBlocks: EmailBodyBlock[]
  recipientsText: string
  topic: AdminEmailTopic
  audienceId: string | null
}

export const toDraftFormState = (
  draft: DraftWorkspaceData,
): DraftFormState => ({
  subject: draft.subject,
  previewText: draft.previewText ?? '',
  bodyBlocks: draft.bodyBlocks,
  recipientsText: formatRecipientsForInput(draft.recipients),
  topic: draft.topic,
  audienceId: draft.audienceId,
})

type UseAdminEmailDraftActionsInput = {
  draft: DraftWorkspaceData
  form: DraftFormState
  parsedRecipients: string[]
  isDirty: boolean
  onCloned: (draftId: string) => void
  onArchived: () => void
  onRestored: (draftId: string) => void
  onFinalSent: (sentRecordId: string) => void
}

/** Save, clone, archive, restore, test send and final send for one draft. */
export const useAdminEmailDraftActions = ({
  draft,
  form,
  parsedRecipients,
  isDirty,
  onCloned,
  onArchived,
  onRestored,
  onFinalSent,
}: UseAdminEmailDraftActionsInput) => {
  const [finalSendOpen, setFinalSendOpen] = useState(false)
  const [confirmedSubject, setConfirmedSubject] = useState('')
  const [finalSendBreakdown, setFinalSendBreakdown] =
    useState<FinalSendBreakdown | null>(null)

  const updateDraftMutation = useUpdateAdminEmailDraft()
  const cloneDraftMutation = useCloneAdminEmailDraft()
  const archiveDraftMutation = useArchiveAdminEmailDraft()
  const restoreDraftMutation = useRestoreAdminEmailDraft()
  const testSendMutation = useTestSendAdminEmailDraft(draft.id)
  const finalSendMutation = useFinalSendAdminEmailDraft()
  const { refetch: refetchRecipients } = useAdminEmailDraftRecipients(draft.id)

  const saveDraft = async () => {
    try {
      const updated = await updateDraftMutation.mutateAsync({
        draftId: draft.id,
        subject: form.subject,
        previewText: form.previewText.trim() ? form.previewText : null,
        bodyBlocks: form.bodyBlocks,
        recipients: parsedRecipients,
        topic: form.topic,
        audienceId: form.audienceId,
      })
      notify.success('Draft saved')
      return updated
    } catch (error) {
      notify.error('Failed to save draft', error)
      return null
    }
  }

  const saveIfDirty = async () =>
    isDirty ? (await saveDraft()) !== null : true

  const testSend = async (testRecipientEmail: string) => {
    if (!(await saveIfDirty())) {
      return false
    }

    try {
      await testSendMutation.mutateAsync({
        draftId: draft.id,
        testRecipientEmail,
      })
      notify.success(`Test email sent to ${testRecipientEmail}`)
      return true
    } catch (error) {
      notify.error('Failed to send test email', error)
      return false
    }
  }

  /** Save, resolve the live recipient set, then open the confirmation. */
  const openFinalSend = async () => {
    if (!(await saveIfDirty())) {
      return
    }

    setConfirmedSubject('')
    setFinalSendBreakdown(null)
    setFinalSendOpen(true)

    const { data, error } = await refetchRecipients()
    if (data) {
      setFinalSendBreakdown(data)
    } else {
      notify.error('Failed to resolve recipients', error ?? undefined)
      setFinalSendOpen(false)
    }
  }

  /** Sends the draft. Rejects on failure, for ConfirmDialog to report. */
  const finalSend = async () => {
    if (!finalSendBreakdown) {
      return
    }

    const sentRecord = await finalSendMutation.mutateAsync({
      draftId: draft.id,
      confirmedSubject: form.subject,
      confirmedRecipientCount: finalSendBreakdown.totalCount,
    })
    notify.success(
      `Email sent to ${finalSendBreakdown.totalCount} recipient${finalSendBreakdown.totalCount === 1 ? '' : 's'}`,
    )
    setConfirmedSubject('')
    onFinalSent(sentRecord.id)
  }

  const clone = async () => {
    try {
      const cloned = await cloneDraftMutation.mutateAsync({ draftId: draft.id })
      notify.success('Draft cloned')
      onCloned(cloned.id)
    } catch (error) {
      notify.error('Failed to clone draft', error)
    }
  }

  /** Archives the draft. Rejects on failure, for ConfirmDialog to report. */
  const archive = async () => {
    await archiveDraftMutation.mutateAsync({ draftId: draft.id })
    notify.success('Draft archived')
    onArchived()
  }

  const restore = async () => {
    try {
      const restored = await restoreDraftMutation.mutateAsync({
        draftId: draft.id,
      })
      notify.success('Draft restored')
      onRestored(restored.id)
    } catch (error) {
      notify.error('Failed to restore draft', error)
    }
  }

  return {
    saveDraft,
    saveIfDirty,
    testSend,
    openFinalSend,
    finalSend,
    clone,
    archive,
    restore,
    finalSendOpen,
    setFinalSendOpen,
    finalSendBreakdown,
    confirmedSubject,
    setConfirmedSubject,
    isSavePending: updateDraftMutation.isPending,
    isTestSendPending: testSendMutation.isPending,
    isFinalSendPending: finalSendMutation.isPending,
    isClonePending: cloneDraftMutation.isPending,
    isRestorePending: restoreDraftMutation.isPending,
  }
}
