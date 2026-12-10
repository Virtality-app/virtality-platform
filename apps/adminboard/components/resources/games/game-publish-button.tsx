'use client'

import { Button } from '@/components/ui/button'
import type { GameAdminRow } from '@/lib/game-admin-row'
import { gamePublishBlockReason } from '@/lib/game-admin-row'
import { gameErrorMessage } from '@/lib/game-errors'
import { notify } from '@/lib/notify'
import { usePublishGame } from '@virtality/react-query'
import { cn } from '@/lib/utils'
import { useId } from 'react'

/**
 * Publishes a Draft or Unpublished game. When it cannot yet, the reason shows
 * beside the button, where keyboard and screen reader users reach it too.
 */
export function GamePublishButton({
  row,
  dirty,
}: {
  row: GameAdminRow
  /** Unsaved edits or a picked thumbnail: publishing would miss them. */
  dirty: boolean
}) {
  const publish = usePublishGame()
  const hintId = useId()
  const reason = gamePublishBlockReason(row, dirty)

  const blocked = reason !== null || publish.isPending

  if (row.state === 'Published') return null

  return (
    <>
      {reason ? (
        <p
          id={hintId}
          className='text-muted-foreground self-center text-sm sm:mr-auto'
        >
          {reason}
        </p>
      ) : null}
      <Button
        type='button'
        variant='outline'
        aria-disabled={blocked}
        aria-describedby={reason ? hintId : undefined}
        className={cn(blocked && 'cursor-not-allowed opacity-50')}
        onClick={() => {
          if (blocked) return
          publish.mutate(
            { id: row.id },
            {
              onSuccess: () => notify.success('Game published'),
              onError: (error) =>
                notify.error('Failed to publish game', gameErrorMessage(error)),
            },
          )
        }}
      >
        Publish
      </Button>
    </>
  )
}
