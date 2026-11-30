'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { notify } from '@/lib/notify'
import { useDeleteImmersiveVideo } from '@virtality/react-query'

export function ImmersiveVideoDeleteDialog({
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
  const { mutateAsync: deleteVideo } = useDeleteImmersiveVideo()
  const displayTitle = title.trim() || 'Untitled'

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Delete video'
      description='Removes the video from the catalog. Physios can remove the file from each headset on their VR video page.'
      target={{ name: displayTitle }}
      confirmLabel='Delete video'
      irreversible
      failureMessage='Failed to delete video'
      onConfirm={async () => {
        await deleteVideo({ id: videoId })
        notify.success(`Deleted ${displayTitle}`)
      }}
    />
  )
}
