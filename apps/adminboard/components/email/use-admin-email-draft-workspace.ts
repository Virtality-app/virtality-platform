import { parseRecipientsFromInput } from '@/lib/admin-email-recipients'
import {
  getAdminEmailDraftPreviewQueryDraftId,
  isAdminEmailDraftReadOnly,
  prepareAdminEmailDraftPreview,
} from '@/lib/admin-email-draft-actions'
import { useAdminEmailDraftPreview } from '@virtality/react-query'
import { useEffect, useMemo, useState } from 'react'
import { useForm, useWatch, type Path } from 'react-hook-form'
import {
  toDraftFormState,
  useAdminEmailDraftActions,
  type DraftFormState,
  type DraftWorkspaceData,
} from './use-admin-email-draft-actions'

export type DraftWorkspaceCallbacks = {
  onCloned: (draftId: string) => void
  onArchived: () => void
  onRestored: (draftId: string) => void
  onFinalSent: (sentRecordId: string) => void
}

type UseAdminEmailDraftWorkspaceInput = DraftWorkspaceCallbacks & {
  draft: DraftWorkspaceData
  isArchived: boolean
}

/**
 * Form state (react-hook-form), dirty tracking, preview/archive dialog state and every draft
 * action for one draft — shared by all composer layouts so they only differ
 * in how they arrange the same pieces.
 */
export const useAdminEmailDraftWorkspace = ({
  draft,
  isArchived,
  ...callbacks
}: UseAdminEmailDraftWorkspaceInput) => {
  const draftForm = useForm<DraftFormState>({
    defaultValues: toDraftFormState(draft),
  })
  // The watched values are always complete: every field has a default.
  const form = useWatch({ control: draftForm.control }) as DraftFormState
  const [previewOpen, setPreviewOpen] = useState(false)
  const [archiveOpen, setArchiveOpen] = useState(false)

  const parsedRecipients = useMemo(
    () => parseRecipientsFromInput(form.recipientsText),
    [form.recipientsText],
  )

  const isDirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(toDraftFormState(draft)),
    [draft, form],
  )

  const actions = useAdminEmailDraftActions({
    draft,
    form,
    parsedRecipients,
    isDirty,
    ...callbacks,
  })

  // Compare the timestamp, not the Date: every refetch (e.g. on window focus)
  // deserialises a new Date, which would wipe unsaved edits.
  const savedAt = new Date(draft.updatedAt).getTime()

  useEffect(() => {
    draftForm.reset(toDraftFormState(draft))
    setPreviewOpen(false)
    setArchiveOpen(false)
    // Reset only for another draft or a newer save, not for every refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.id, savedAt])

  const previewQueryDraftId = getAdminEmailDraftPreviewQueryDraftId({
    previewOpen,
    isDirty,
    draftId: draft.id,
  })

  const {
    data: preview,
    refetch: refetchPreview,
    isFetching: isPreviewFetching,
  } = useAdminEmailDraftPreview(previewQueryDraftId)

  const openPreview = async () => {
    const canPreview = await prepareAdminEmailDraftPreview({
      isDirty,
      saveDraft: actions.saveDraft,
    })
    if (!canPreview) {
      return
    }

    setPreviewOpen(true)
    void refetchPreview()
  }

  const patch = (update: Partial<DraftFormState>) => {
    for (const [name, value] of Object.entries(update)) {
      draftForm.setValue(name as Path<DraftFormState>, value, {
        shouldDirty: true,
      })
    }
  }

  const readOnly = isAdminEmailDraftReadOnly({
    isArchived,
    isFinalSent: draft.isFinalSent,
  })

  return {
    draft,
    isArchived,
    form,
    patch,
    parsedRecipients,
    isDirty,
    readOnly,
    actions,
    preview: {
      open: previewOpen,
      setOpen: setPreviewOpen,
      data: preview,
      isFetching: isPreviewFetching,
      openPreview,
    },
    archive: { open: archiveOpen, setOpen: setArchiveOpen },
  }
}

export type AdminEmailDraftWorkspaceState = ReturnType<
  typeof useAdminEmailDraftWorkspace
>
