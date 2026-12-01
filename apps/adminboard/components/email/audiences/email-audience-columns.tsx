'use client'

import { ColumnHeader } from '@/components/tables/header-cell'
import { describeEmailAudienceRule } from '@/lib/email-audience-form'
import type { ColumnDef } from '@tanstack/react-table'
import type { EmailAudienceRule } from '@virtality/shared/types'
import { format } from 'date-fns'

export type EmailAudienceRow = {
  id: string
  name: string
  description: string | null
  rule: EmailAudienceRule
  includeEmails: string[]
  excludeEmails: string[]
  attachedDraftCount: number
  updatedAt: string | Date
}

const numericMeta = {
  headerClassName: 'text-right',
  cellClassName: 'text-right font-mono text-sm tabular-nums',
}

export const emailAudienceColumns: ColumnDef<EmailAudienceRow>[] = [
  {
    id: 'name',
    // Search matches the description too.
    accessorFn: (audience) =>
      [audience.name, audience.description].filter(Boolean).join(' '),
    header: ({ column }) => <ColumnHeader column={column} title='Name' />,
    cell: ({ row }) => (
      <>
        <p className='truncate font-medium'>{row.original.name}</p>
        {row.original.description ? (
          <p className='text-muted-foreground truncate text-xs'>
            {row.original.description}
          </p>
        ) : null}
      </>
    ),
    meta: { cellClassName: 'max-w-72' },
  },
  {
    id: 'rule',
    accessorFn: (audience) =>
      describeEmailAudienceRule(audience.rule, audience.includeEmails.length),
    header: 'Rule',
    enableSorting: false,
    meta: { cellClassName: 'text-muted-foreground max-w-96 truncate' },
  },
  {
    id: 'pinned',
    accessorFn: (audience) => audience.includeEmails.length,
    header: 'Pinned',
    enableGlobalFilter: false,
    cell: ({ row }) =>
      `+${row.original.includeEmails.length} / −${row.original.excludeEmails.length}`,
    meta: numericMeta,
  },
  {
    id: 'drafts',
    accessorKey: 'attachedDraftCount',
    header: 'Drafts',
    enableGlobalFilter: false,
    meta: numericMeta,
  },
  {
    id: 'updated',
    accessorFn: (audience) => new Date(audience.updatedAt),
    sortingFn: 'datetime',
    header: ({ column }) => <ColumnHeader column={column} title='Updated' />,
    cell: ({ row }) => format(new Date(row.original.updatedAt), 'MMM d, HH:mm'),
    meta: { cellClassName: 'text-muted-foreground whitespace-nowrap' },
  },
]
