'use client'

import { GameDeleteDialog } from '@/components/resources/games/game-delete-dialog'
import { GameUnpublishDialog } from '@/components/resources/games/game-unpublish-dialog'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useDropdownMenu } from '@/hooks/use-dropdown-menu-action'
import type { GameAdminRow, GameRowAction } from '@/lib/game-admin-row'
import { gameRowActions } from '@/lib/game-admin-row'
import { Ellipsis } from 'lucide-react'
import { useState } from 'react'

export type GameRowActionHandlers = {
  onEdit: (row: GameAdminRow) => void
  onPublish: (row: GameAdminRow) => void
}

export function GameRowActions({
  row,
  handlers,
}: {
  row: GameAdminRow
  handlers: GameRowActionHandlers
}) {
  const { open, setOpen, runAfterClose } = useDropdownMenu()
  const [unpublishOpen, setUnpublishOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const actions = gameRowActions(row)

  const run = (action: GameRowAction) => {
    if (action === 'Edit') handlers.onEdit(row)
    else if (action === 'Publish') handlers.onPublish(row)
    else if (action === 'Unpublish') setUnpublishOpen(true)
    else setDeleteOpen(true)
  }

  return (
    <>
      <span data-testid='game-row-actions' className='sr-only'>
        {actions.join(', ')}
      </span>
      <DropdownMenu open={open} onOpenChange={setOpen} modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            size='icon'
            variant='ghost'
            className='size-6'
            aria-label='Row actions'
          >
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent id='actions'>
          {actions.map((action) => (
            <DropdownMenuItem
              key={action}
              onSelect={() => runAfterClose(() => run(action))}
            >
              {action}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <GameUnpublishDialog
        open={unpublishOpen}
        onOpenChange={setUnpublishOpen}
        gameId={row.id}
        title={row.title}
        gameKey={row.gameKey}
      />
      <GameDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        gameId={row.id}
        title={row.title}
        gameKey={row.gameKey}
      />
    </>
  )
}
