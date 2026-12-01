'use client'

import { ColumnHeader } from '@/components/tables/header-cell'
import type { ColumnDef } from '@tanstack/react-table'
import type { EmailOptOutScope } from '@virtality/shared/types'
import { getEmailOptOutScopeLabel } from '@virtality/shared/utils'
import { Badge } from '@virtality/ui/components/badge'
import { format } from 'date-fns'

export type EmailOptOutRow = {
  id: string
  email: string
  scope: EmailOptOutScope
  source: 'recipient_link' | 'admin'
  note: string | null
  createdAt: string | Date
}

const sourceLabel: Record<EmailOptOutRow['source'], string> = {
  recipient_link: 'Email link',
  admin: 'Admin',
}

export const emailOptOutColumns: ColumnDef<EmailOptOutRow>[] = [
  {
    accessorKey: 'email',
    header: ({ column }) => <ColumnHeader column={column} title='Email' />,
    meta: { cellClassName: 'font-medium' },
  },
  {
    id: 'scope',
    accessorFn: (row) => getEmailOptOutScopeLabel(row.scope),
    header: ({ column }) => <ColumnHeader column={column} title='Scope' />,
    cell: ({ row }) => (
      <Badge variant={row.original.scope === 'all' ? 'default' : 'secondary'}>
        {getEmailOptOutScopeLabel(row.original.scope)}
      </Badge>
    ),
  },
  {
    id: 'source',
    accessorFn: (row) => sourceLabel[row.source],
    header: ({ column }) => <ColumnHeader column={column} title='Source' />,
  },
  {
    id: 'recorded',
    accessorFn: (row) => new Date(row.createdAt),
    sortingFn: 'datetime',
    header: ({ column }) => <ColumnHeader column={column} title='Recorded' />,
    cell: ({ row }) =>
      format(new Date(row.original.createdAt), 'MMM d, yyyy HH:mm'),
    meta: { cellClassName: 'text-muted-foreground text-xs' },
  },
  {
    id: 'note',
    accessorFn: (row) => row.note ?? '',
    header: 'Note',
    enableSorting: false,
    meta: { cellClassName: 'text-muted-foreground max-w-60 truncate text-xs' },
  },
]
