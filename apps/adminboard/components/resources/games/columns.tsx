'use client'

import { GameRowActions } from '@/components/resources/games/game-row-actions'
import type { GameRowActionHandlers } from '@/components/resources/games/game-row-actions'
import { GameStateBadge } from '@/components/resources/games/game-state-badge'
import DateCell from '@/components/tables/date-cell'
import { ColumnHeader } from '@/components/tables/header-cell'
import type { GameAdminRow } from '@/lib/game-admin-row'
import { gameDisplayTitle } from '@/lib/game-admin-row'
import { ColumnDef } from '@tanstack/react-table'
import { cn } from '@/lib/utils'

export function createGameColumns(
  handlers: GameRowActionHandlers,
): ColumnDef<GameAdminRow>[] {
  return [
    {
      accessorKey: 'thumbnailUrl',
      header: 'Thumbnail',
      enableSorting: false,
      cell: ({ row }) =>
        row.original.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={row.original.thumbnailUrl}
            alt=''
            className={cn('size-12 rounded object-cover')}
          />
        ) : (
          <div className={cn('bg-muted size-12 rounded')} />
        ),
    },
    {
      accessorKey: 'title',
      header: ({ column }) => <ColumnHeader column={column} title='Title' />,
      cell: ({ row }) => gameDisplayTitle(row.original),
    },
    {
      accessorKey: 'gameKey',
      header: ({ column }) => <ColumnHeader column={column} title='Game ID' />,
      cell: ({ row }) => (
        <span className={cn('font-mono text-sm')}>{row.original.gameKey}</span>
      ),
    },
    {
      accessorKey: 'needsRoomScan',
      header: ({ column }) => (
        <ColumnHeader column={column} title='Needs a room scan' />
      ),
      cell: ({ row }) => (row.original.needsRoomScan ? 'Yes' : 'No'),
    },
    {
      accessorKey: 'state',
      header: ({ column }) => (
        <ColumnHeader column={column} title='Game State' />
      ),
      filterFn: (row, _id, value: string[]) => {
        if (!value?.length) return true
        return value.includes(row.original.state)
      },
      cell: ({ row }) => <GameStateBadge state={row.original.state} />,
    },
    {
      accessorKey: 'updatedAt',
      header: ({ column }) => <ColumnHeader column={column} title='Updated' />,
      cell: ({ row, column }) => <DateCell row={row} id={column.id} />,
    },
    {
      id: 'actions',
      enableSorting: false,
      cell: ({ row }) => (
        <GameRowActions row={row.original} handlers={handlers} />
      ),
    },
  ]
}
