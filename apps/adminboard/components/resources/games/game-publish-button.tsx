'use client'

import { Button } from '@/components/ui/button'
import type { GameAdminRow } from '@/lib/game-admin-row'
import { gamePublishPreconditionLabel } from '@/lib/game-admin-row'
import { gameErrorMessage } from '@/lib/game-errors'
import { notify } from '@/lib/notify'
import { usePublishGame } from '@virtality/react-query'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@virtality/ui/components/tooltip'

/** Publishes a Draft or Unpublished game; says why when it cannot yet. */
export function GamePublishButton({ row }: { row: GameAdminRow }) {
  const publish = usePublishGame()
  const precondition = gamePublishPreconditionLabel(row)
  const canPublish = row.state !== 'Published' && !precondition

  if (row.state === 'Published') return null

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span>
            <Button
              type='button'
              variant='outline'
              disabled={!canPublish || publish.isPending}
              onClick={() =>
                publish.mutate(
                  { id: row.id },
                  {
                    onSuccess: () => notify.success('Game published'),
                    onError: (error) =>
                      notify.error(
                        'Failed to publish game',
                        gameErrorMessage(error),
                      ),
                  },
                )
              }
            >
              Publish
            </Button>
          </span>
        </TooltipTrigger>
        {precondition ? <TooltipContent>{precondition}</TooltipContent> : null}
      </Tooltip>
    </TooltipProvider>
  )
}
