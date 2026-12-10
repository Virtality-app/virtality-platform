'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { gameErrorMessage } from '@/lib/game-errors'
import { notify } from '@/lib/notify'
import { useDeleteGame } from '@virtality/react-query'

export function GameDeleteDialog({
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
  const { mutateAsync: deleteGame } = useDeleteGame()
  const displayTitle = title.trim() || 'Untitled'

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Delete game'
      description='Removes the game and its thumbnail from the catalog. Past Game Sessions keep its title and Game ID.'
      target={{ name: displayTitle, detail: gameKey }}
      confirmLabel='Delete game'
      irreversible
      failureMessage='Failed to delete game'
      onConfirm={async () => {
        try {
          await deleteGame({ id: gameId })
        } catch (error) {
          throw new Error(gameErrorMessage(error) || 'Try again in a moment.')
        }
        notify.success(`Deleted ${displayTitle}`)
      }}
    />
  )
}
