'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { notify } from '@/lib/notify'
import { useUnpublishImmersiveVideo } from '@virtality/react-query'

export function ImmersiveVideoUnpublishDialog({
  open,
  onOpenChange,
  videoId,
  title,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  videoId: string
  title: string
}) {
  const { mutateAsync: unpublish } = useUnpublishImmersiveVideo()
  const displayTitle = title.trim() || 'Untitled'

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Unpublish video'
      description="Physios won't see it in the catalog, and headsets that already have it can't play it until it's published again."
      target={{ name: displayTitle }}
      confirmLabel='Unpublish'
      destructive
      failureMessage='Failed to unpublish video'
      onConfirm={async () => {
        await unpublish({ id: videoId })
        notify.success(`Unpublished ${displayTitle}`)
      }}
    />
  )
}
