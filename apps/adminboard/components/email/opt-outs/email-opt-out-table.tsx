'use client'

import EmptyState from '@/components/shared/empty-state'
import {
  DataTableBody,
  DataTableFooter,
  DataTableHeader,
} from '@virtality/ui/components/data-table'
import { useResourceTable } from '@virtality/ui/lib/use-resource-table'
import {
  emailOptOutColumns,
  type EmailOptOutRow,
} from './email-opt-out-columns'

type EmailOptOutTableProps = {
  optOuts: EmailOptOutRow[]
}

export const EmailOptOutTable = ({ optOuts }: EmailOptOutTableProps) => {
  const { table, globalFilter, setGlobalFilter } = useResourceTable({
    tableId: 'email-opt-outs',
    data: optOuts,
    columns: emailOptOutColumns,
    getRowId: (row) => row.id,
  })

  return (
    <div>
      <DataTableHeader
        table={table}
        globalFilter={globalFilter}
        setGlobalFilter={setGlobalFilter}
      />
      <DataTableBody
        table={table}
        columns={emailOptOutColumns}
        emptyState={
          optOuts.length === 0 ? (
            <EmptyState
              className='rounded-none border-0'
              title='No Opt-outs recorded.'
              description='When a recipient asks not to receive email, record it here. Final Send skips them.'
            />
          ) : (
            <EmptyState
              className='rounded-none border-0'
              title='No Opt-outs match your search.'
            />
          )
        }
      />
      <DataTableFooter table={table} />
    </div>
  )
}
