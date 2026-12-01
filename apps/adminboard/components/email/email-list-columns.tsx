'use client'

import { ColumnHeader } from '@/components/tables/header-cell'
import { Button } from '@/components/ui/button'
import {
  EMAIL_LIST_STATUS_LABELS,
  getEmailListSubject,
  type EmailListItem,
} from '@/lib/email-list-items'
import { cn } from '@/lib/utils'
import type { ColumnDef } from '@tanstack/react-table'
import { getAdminEmailTopicLabel } from '@virtality/shared/utils'
import { format } from 'date-fns'
import { RotateCcw } from 'lucide-react'
import { EmailStatusBadge } from './email-status-badge'

type EmailListColumnOptions = {
  onRestoreDraft: (draftId: string) => void
  isRestoringDraft: boolean
}

export const createEmailListColumns = ({
  onRestoreDraft,
  isRestoringDraft,
}: EmailListColumnOptions): ColumnDef<EmailListItem>[] => [
  {
    id: 'subject',
    accessorFn: getEmailListSubject,
    header: ({ column }) => <ColumnHeader column={column} title='Subject' />,
    cell: ({ row }) => (
      <span
        className={cn(
          'block max-w-80 truncate font-medium',
          !row.original.subject.trim() && 'text-muted-foreground font-normal',
        )}
      >
        {getEmailListSubject(row.original)}
      </span>
    ),
  },
  {
    id: 'status',
    accessorFn: (item) => EMAIL_LIST_STATUS_LABELS[item.status],
    header: ({ column }) => <ColumnHeader column={column} title='Status' />,
    cell: ({ row }) => <EmailStatusBadge status={row.original.status} />,
  },
  {
    id: 'topic',
    accessorFn: (item) => getAdminEmailTopicLabel(item.topic),
    header: ({ column }) => <ColumnHeader column={column} title='Topic' />,
  },
  {
    id: 'audience',
    accessorFn: (item) => item.audienceName ?? '—',
    header: ({ column }) => <ColumnHeader column={column} title='Audience' />,
    meta: { cellClassName: 'text-muted-foreground' },
  },
  {
    id: 'recipients',
    accessorKey: 'recipientCount',
    header: 'Recipients',
    cell: ({ row }) => (
      <>
        {row.original.recipientCount}
        {row.original.failedCount > 0 ? (
          <span className='text-destructive'>
            {' '}
            · {row.original.failedCount} failed
          </span>
        ) : null}
      </>
    ),
    meta: {
      headerClassName: 'text-right',
      cellClassName: 'text-right font-mono text-sm tabular-nums',
    },
  },
  {
    id: 'updated',
    accessorFn: (item) => new Date(item.at),
    sortingFn: 'datetime',
    header: ({ column }) => <ColumnHeader column={column} title='Updated' />,
    cell: ({ row }) => format(new Date(row.original.at), 'MMM d, HH:mm'),
    meta: { cellClassName: 'text-muted-foreground whitespace-nowrap' },
  },
  {
    id: 'actions',
    header: () => <span className='sr-only'>Actions</span>,
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) =>
      row.original.status === 'archived' ? (
        <Button
          type='button'
          variant='ghost'
          size='icon'
          className='size-7'
          title='Restore draft'
          aria-label='Restore draft'
          disabled={isRestoringDraft}
          onClick={() => onRestoreDraft(row.original.id)}
        >
          <RotateCcw className='size-3.5' />
        </Button>
      ) : null,
    meta: { headerClassName: 'w-10' },
  },
]
