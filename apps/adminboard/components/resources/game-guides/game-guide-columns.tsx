'use client'

import DateCell from '@/components/tables/date-cell'
import { ColumnHeader } from '@/components/tables/header-cell'
import { GAME_GUIDE_SLOT_PLACEMENT } from '@/lib/game-guide'
import type { ColumnDef } from '@tanstack/react-table'
import {
  GAME_GUIDE_SLOT_TITLES,
  type GameGuideItem,
} from '@virtality/shared/types'
import { GameGuideRowActions } from './game-guide-row-actions'
import { GameGuideThumbnail } from './game-guide-thumbnail'

/** A guide that has a video: the table only lists those. */
export type GameGuideRow = GameGuideItem & {
  objectKey: string
  cdnUrl: string
  title: string
}

export type GameGuideRowHandlers = {
  onPlay: (row: GameGuideRow) => void
  onChange: (row: GameGuideRow) => void
  onRemove: (row: GameGuideRow) => void
}

export const toGameGuideRows = (guides: GameGuideItem[]): GameGuideRow[] =>
  guides.flatMap((guide) =>
    guide.objectKey && guide.cdnUrl
      ? [
          {
            ...guide,
            objectKey: guide.objectKey,
            cdnUrl: guide.cdnUrl,
            title: GAME_GUIDE_SLOT_TITLES[guide.slot],
          },
        ]
      : [],
  )

export function createGameGuideColumns(
  handlers: GameGuideRowHandlers,
): ColumnDef<GameGuideRow>[] {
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
      header: ({ column }) => <ColumnHeader column={column} title='Guide' />,
      cell: ({ row }) => (
        <div className='flex max-w-sm flex-col gap-0.5'>
          <span className='font-medium'>{row.original.title}</span>
          <span className='text-muted-foreground text-sm text-pretty'>
            {GAME_GUIDE_SLOT_PLACEMENT[row.original.slot]}
          </span>
        </div>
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
