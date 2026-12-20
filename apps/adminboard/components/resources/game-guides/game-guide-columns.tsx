'use client'

import DateCell from '@/components/tables/date-cell'
import { ColumnHeader } from '@/components/tables/header-cell'
import type { ColumnDef } from '@tanstack/react-table'
import type { GameGuideItem } from '@virtality/shared/types'
import { GameGuideRowActions } from './game-guide-row-actions'
import { GameGuideThumbnail } from './game-guide-thumbnail'

export type GameGuideRowHandlers = {
  onPlay: (guide: GameGuideItem) => void
  onChange: (guide: GameGuideItem) => void
  onRemove: (guide: GameGuideItem) => void
}

export function createGameGuideColumns(
  handlers: GameGuideRowHandlers,
): ColumnDef<GameGuideItem>[] {
  return [
    {
      id: 'thumbnail',
      header: 'Video',
      enableSorting: false,
      cell: ({ row }) => (
        <GameGuideThumbnail
          src={row.original.cdnUrl}
          title={row.original.title}
          onPlay={() => handlers.onPlay(row.original)}
        />
      ),
    },
    {
      accessorKey: 'title',
      header: ({ column }) => <ColumnHeader column={column} title='Name' />,
      cell: ({ row }) => (
        <span className='font-medium'>{row.original.title}</span>
      ),
    },
    {
      accessorKey: 'guideKey',
      header: ({ column }) => <ColumnHeader column={column} title='Guide ID' />,
      cell: ({ row }) => (
        <span className='font-mono text-sm'>{row.original.guideKey}</span>
      ),
    },
    {
      accessorKey: 'objectKey',
      header: ({ column }) => <ColumnHeader column={column} title='File' />,
      cell: ({ row }) => (
        <span
          className='text-muted-foreground block max-w-64 truncate font-mono text-xs'
          title={row.original.objectKey}
        >
          {row.original.objectKey}
        </span>
      ),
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
        <GameGuideRowActions
          title={row.original.title}
          onChange={() => handlers.onChange(row.original)}
          onRemove={() => handlers.onRemove(row.original)}
        />
      ),
    },
  ]
}
