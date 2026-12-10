'use client'

import { GameForm } from '@/components/resources/games/game-form'
import { GamePublishButton } from '@/components/resources/games/game-publish-button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { GameAdminRow } from '@/lib/game-admin-row'

/** Create a game (`row` null) or edit one. */
export function GameDialog({
  open,
  row,
  onOpenChange,
}: {
  open: boolean
  row: GameAdminRow | null
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>
            {row ? row.title.trim() || 'Game' : 'New game'}
          </DialogTitle>
        </DialogHeader>
        {open ? (
          <GameForm
            key={row?.id ?? 'new'}
            row={row}
            onDone={() => onOpenChange(false)}
            onCancel={() => onOpenChange(false)}
            extraAction={row ? <GamePublishButton row={row} /> : null}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
