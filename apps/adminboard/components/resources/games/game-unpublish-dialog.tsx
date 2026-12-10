'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { gameErrorMessage } from '@/lib/game-errors'
import { notify } from '@/lib/notify'
import { useUnpublishGame } from '@virtality/react-query'

export function GameUnpublishDialog({
  open,
  onOpenChange,
  gameId,
  title,
  gameKey,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  gameId: string
  title: string
  gameKey: string
}) {
  const { mutateAsync: unpublish } = useUnpublishGame()
  const displayTitle = title.trim() || 'Untitled'

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Unpublish game'
      description='Physios stop seeing this game in the Console. Past Game Sessions keep its title.'
      target={{ name: displayTitle, detail: gameKey }}
      confirmLabel='Unpublish'
      destructive
      failureMessage='Failed to unpublish game'
      onConfirm={async () => {
        try {
          await unpublish({ id: gameId })
        } catch (error) {
          throw new Error(gameErrorMessage(error) || 'Try again in a moment.')
        }
        notify.success(`Unpublished ${displayTitle}`)
      }}
    />
  )
}
