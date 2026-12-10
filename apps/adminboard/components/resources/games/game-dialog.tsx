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
import { useState } from 'react'

/** Create a game (`row` null) or edit one. */
export function GameDialog({
  open,
  row,
  onOpenChange,
  onCreated,
  awaitingRow = false,
}: {
  open: boolean
  row: GameAdminRow | null
  onOpenChange: (open: boolean) => void
  onCreated?: (row: GameAdminRow) => void
  /** Edit target chosen, row not loaded yet. */
  awaitingRow?: boolean
}) {
  // Each opening is a new session, so a form never carries values or a picked
  // file from an earlier one. The create-to-edit switch stays in one session.
  const [session, setSession] = useState(0)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setSession((current) => current + 1)
  }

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
            key={session}
            row={row}
            onDone={() => onOpenChange(false)}
            onCancel={() => onOpenChange(false)}
            onCreated={onCreated}
            awaitingRow={awaitingRow}
            extraAction={
              row
                ? ({ dirty }) => <GamePublishButton row={row} dirty={dirty} />
                : undefined
            }
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
