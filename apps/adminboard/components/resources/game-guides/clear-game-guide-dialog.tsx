'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { notify } from '@/lib/notify'
import type { GameGuideItem } from '@virtality/shared/types'
import { useClearGameGuide } from '@virtality/react-query'

/** Empties a slot. The Bucket Object stays in storage. */
export function ClearGameGuideDialog({
  guide,
  title,
  open,
  onOpenChange,
}: {
  guide: GameGuideItem
  title: string
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { mutateAsync: clearGameGuide } = useClearGameGuide()

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Remove guide video'
      description='The console shows this guide without a video until you choose another. The Bucket Object stays in storage.'
      target={
        guide.objectKey
          ? { name: `${title} guide`, detail: guide.objectKey }
          : undefined
      }
      confirmLabel='Remove video'
      destructive
      confirmDisabled={!guide.objectKey}
      failureMessage='Failed to remove the guide video'
      onConfirm={async () => {
        await clearGameGuide({ slot: guide.slot })
        notify.success(`${title} guide video removed`)
      }}
    />
  )
}
