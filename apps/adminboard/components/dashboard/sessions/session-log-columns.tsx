'use client'

import { formatSessionDate, formatSessionTime } from '@/lib/dashboard-format'
import type { SessionLogRow } from '@/lib/dashboard-types'
import type { ColumnDef } from '@tanstack/react-table'
import { SessionTypeBadge } from '../session-type-badge'
import { NotSavedBadge } from './not-saved-badge'
import { SessionDurationBar } from './session-duration-bar'

const describeContent = (row: SessionLogRow): string => {
  const exercises =
    row.exerciseCount > 0
      ? `${row.exerciseCount} exercise${row.exerciseCount === 1 ? '' : 's'}`
      : null
  return [row.programName ?? 'Unnamed program', exercises]
    .filter(Boolean)
    .join(' · ')
}

/** The server orders and pages the log, so the headers don't sort. */
export const sessionLogColumns: ColumnDef<SessionLogRow>[] = [
  {
    id: 'started',
    header: 'Started',
    cell: ({ row }) => (
      <>
        <div>{formatSessionDate(row.original.startedAt)}</div>
        <div className='text-muted-foreground text-xs'>
          {formatSessionTime(row.original.startedAt)}
        </div>
      </>
    ),
    meta: { cellClassName: 'whitespace-nowrap' },
  },
  { id: 'clinician', header: 'Clinician', accessorKey: 'userLabel' },
  { id: 'patient', header: 'Patient', accessorKey: 'patientName' },
  {
    id: 'type',
    header: 'Type',
    cell: ({ row }) => (
      <div className='flex flex-wrap gap-1.5'>
        <SessionTypeBadge type={row.original.type} />
        {row.original.notSaved ? <NotSavedBadge /> : null}
      </div>
    ),
  },
  {
    id: 'content',
    header: 'What ran',
    accessorFn: describeContent,
    meta: { cellClassName: 'text-muted-foreground max-w-72 truncate' },
  },
  {
    id: 'duration',
    header: 'Duration',
    cell: ({ row }) => <SessionDurationBar row={row.original} />,
    meta: { cellClassName: 'w-56 min-w-40' },
  },
  {
    id: 'pain',
    header: 'Pain (NPRS)',
    accessorFn: (row) => row.nprs ?? '—',
    meta: { cellClassName: 'whitespace-nowrap' },
  },
]
