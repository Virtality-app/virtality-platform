'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { notify } from '@/lib/notify'
import type { GameGuideItem } from '@virtality/shared/types'
import { useRemoveGameGuide } from '@virtality/react-query'

/** Deletes a guide. Its Bucket Object stays in storage. */
export function RemoveGameGuideDialog({
  guide,
  open,
  onOpenChange,
}: {
  guide: GameGuideItem
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { mutateAsync: removeGameGuide } = useRemoveGameGuide()

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Remove guide'
      description={`If the console uses the Guide ID ${guide.guideKey}, it shows that step without a video until a guide with this ID is added again. The Bucket Object stays in storage.`}
      target={{ name: guide.title, detail: guide.guideKey }}
      confirmLabel='Remove guide'
      destructive
      failureMessage='Failed to remove the guide'
      onConfirm={async () => {
        await removeGameGuide({ guideKey: guide.guideKey })
        notify.success(`${guide.title} guide removed`)
      }}
    />
  )
}
