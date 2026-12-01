'use client'

import { ColumnHeader } from '@/components/tables/header-cell'
import { formatLastActive, formatMinutes } from '@/lib/dashboard-format'
import type { ClinicianActivity } from '@/lib/dashboard-types'
import type { ColumnDef } from '@tanstack/react-table'
import { TypeSplitBar } from '../type-split-bar'

type ClinicianColumnOptions = {
  /** Most sessions any clinician ran; the session bars scale to it. */
  maxSessions: number
  /** Most therapy minutes any clinician logged; the time bars scale to it. */
  maxMinutes: number
  now: Date
}

const rightAligned = {
  headerClassName: 'text-right [&>div]:justify-end',
  cellClassName: 'text-right whitespace-nowrap',
}

export const createClinicianColumns = ({
  maxSessions,
  maxMinutes,
  now,
}: ClinicianColumnOptions): ColumnDef<ClinicianActivity>[] => [
  {
    id: 'clinician',
    accessorKey: 'userLabel',
    header: ({ column }) => <ColumnHeader column={column} title='Clinician' />,
    meta: { cellClassName: 'font-medium' },
  },
  {
    id: 'activePatients',
    accessorKey: 'activePatients',
    enableGlobalFilter: false,
    header: ({ column }) => (
      <ColumnHeader column={column} title='Active patients' />
    ),
    cell: ({ row }) => (
      <>
        {row.original.activePatients}{' '}
        <span className='text-muted-foreground'>
          of {row.original.totalPatients}
        </span>
      </>
    ),
    meta: rightAligned,
  },
  {
    id: 'sessions',
    accessorKey: 'sessionCount',
    enableGlobalFilter: false,
    header: ({ column }) => (
      <ColumnHeader column={column} title='Sessions by type' />
    ),
    cell: ({ row }) => {
      const { sessionCount, sessionsByType } = row.original
      return (
        <div className='flex min-w-40 flex-col gap-1.5'>
          <TypeSplitBar
            counts={sessionsByType}
            scaleMax={maxSessions}
            label={`${sessionCount} sessions`}
            className='h-3 rounded-sm'
          />
          <span className='text-muted-foreground text-xs'>
            {sessionCount} sessions · {sessionsByType.exercise} exercise ·{' '}
            {sessionsByType.vr} VR
          </span>
        </div>
      )
    },
  },
  {
    id: 'timeInTherapy',
    accessorKey: 'totalMinutes',
    enableGlobalFilter: false,
    header: ({ column }) => (
      <ColumnHeader column={column} title='Time in therapy' />
    ),
    cell: ({ row }) => (
      <div className='flex min-w-40 flex-col gap-1.5'>
        <TypeSplitBar
          counts={row.original.minutesByType}
          scaleMax={maxMinutes}
          label={`${formatMinutes(row.original.totalMinutes)} in therapy`}
          className='h-3 rounded-sm'
        />
        <span className='text-muted-foreground text-xs'>
          {formatMinutes(row.original.totalMinutes)} total
        </span>
      </div>
    ),
  },
  {
    id: 'averageLength',
    accessorKey: 'averageMinutes',
    enableGlobalFilter: false,
    header: ({ column }) => <ColumnHeader column={column} title='Avg length' />,
    cell: ({ row }) => formatMinutes(row.original.averageMinutes),
    meta: {
      ...rightAligned,
      cellClassName: 'text-right font-mono text-xs tabular-nums',
    },
  },
  {
    id: 'vrPatients',
    accessorKey: 'vrPatients',
    enableGlobalFilter: false,
    header: ({ column }) => (
      <ColumnHeader column={column} title='Patients on VR' />
    ),
    cell: ({ row }) => (
      <>
        {row.original.vrPatients}{' '}
        <span className='text-muted-foreground'>
          of {row.original.activePatients}
        </span>
      </>
    ),
    meta: rightAligned,
  },
  {
    id: 'lastSession',
    accessorFn: (clinician) =>
      clinician.lastSessionAt ? new Date(clinician.lastSessionAt) : undefined,
    sortingFn: 'datetime',
    sortUndefined: 'last',
    enableGlobalFilter: false,
    header: ({ column }) => (
      <ColumnHeader column={column} title='Last session' />
    ),
    cell: ({ row }) => formatLastActive(row.original.lastSessionAt, now),
    meta: {
      ...rightAligned,
      cellClassName: 'text-muted-foreground text-right whitespace-nowrap',
    },
  },
]
