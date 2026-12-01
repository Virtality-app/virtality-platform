'use client'

import EmptyState from '@/components/shared/empty-state'
import type { ClinicianActivity } from '@/lib/dashboard-types'
import {
  DataTableBody,
  DataTableFooter,
  DataTableHeader,
} from '@virtality/ui/components/data-table'
import { useResourceTable } from '@virtality/ui/lib/use-resource-table'
import { useMemo } from 'react'
import { SessionTypeLegend } from '../session-type-legend'
import { createClinicianColumns } from './clinician-columns'

type ClinicianTableProps = {
  clinicians: ClinicianActivity[]
}

export function ClinicianTable({ clinicians }: ClinicianTableProps) {
  const columns = useMemo(
    () =>
      createClinicianColumns({
        maxSessions: Math.max(1, ...clinicians.map((c) => c.sessionCount)),
        maxMinutes: Math.max(1, ...clinicians.map((c) => c.totalMinutes)),
        // One clock per report so every "last session" cell agrees on now.
        now: new Date(),
      }),
    [clinicians],
  )
  const { table, globalFilter, setGlobalFilter } = useResourceTable({
    tableId: 'dashboard-clinicians',
    data: clinicians,
    columns,
    getRowId: (clinician) => clinician.userId,
  })

  return (
    <div>
      <DataTableHeader
        table={table}
        globalFilter={globalFilter}
        setGlobalFilter={setGlobalFilter}
      >
        <SessionTypeLegend className='ml-auto' />
      </DataTableHeader>
      <DataTableBody
        table={table}
        columns={columns}
        emptyState={
          clinicians.length === 0 ? (
            <EmptyState
              className='rounded-none border-0'
              title='No clinicians with patients yet.'
            />
          ) : (
            <EmptyState
              className='rounded-none border-0'
              title='No clinicians match your search.'
            />
          )
        }
      />
      <p className='text-muted-foreground pt-3 text-xs'>
        Active patients had a session in this period, out of all patients the
        clinician has added.
      </p>
      <DataTableFooter table={table} />
    </div>
  )
}
