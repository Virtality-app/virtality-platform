'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { notify } from '@/lib/notify'
import type { PromoVideoItem } from '@virtality/shared/types'
import { useClearPromoVideo } from '@virtality/react-query'

type ClearPromoVideoDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  promoVideo: PromoVideoItem | null
}

export function ClearPromoVideoDialog({
  open,
  onOpenChange,
  promoVideo,
}: ClearPromoVideoDialogProps) {
  const { mutateAsync: clearPromoVideo } = useClearPromoVideo()

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Clear promo video'
      description='Removes the promo video from the landing page. The section hides until another MP4 is assigned. The Bucket Object stays in storage.'
      target={
        promoVideo
          ? { name: 'Landing-page promo video', detail: promoVideo.objectKey }
          : undefined
      }
      confirmLabel='Clear assignment'
      destructive
      confirmDisabled={!promoVideo}
      failureMessage='Failed to clear promo video'
      onConfirm={async () => {
        if (!promoVideo) return
        await clearPromoVideo(undefined)
        notify.success('Promo video cleared from the landing page')
      }}
    />
  )
}
