'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { notify } from '@/lib/notify'
import type {
  HighlightCardCollection,
  HighlightCardListItem,
} from '@virtality/shared/types'
import { useRemoveHighlightCard } from '@virtality/react-query'

type RemoveHighlightCardDialogProps = {
  collection: HighlightCardCollection
  open: boolean
  onOpenChange: (open: boolean) => void
  card: HighlightCardListItem | null
}

export function RemoveHighlightCardDialog({
  collection,
  open,
  onOpenChange,
  card,
}: RemoveHighlightCardDialogProps) {
  const { mutateAsync: removeHighlightCard } =
    useRemoveHighlightCard(collection)
  const title = card?.title.trim() || 'Untitled card'

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Remove highlight card'
      description='Removes this card from the website. The change goes live immediately.'
      target={card ? { name: title } : undefined}
      confirmLabel='Remove card'
      irreversible
      confirmDisabled={!card}
      failureMessage='Failed to remove highlight card'
      onConfirm={async () => {
        if (!card) return
        await removeHighlightCard({ id: card.id })
        notify.success(`Removed ${title}`)
      }}
    />
  )
}
