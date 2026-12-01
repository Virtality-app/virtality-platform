'use client'

import EmptyState from '@/components/shared/empty-state'
import { Button } from '@/components/ui/button'
import {
  DataTableBody,
  DataTableFooter,
  DataTableHeader,
} from '@virtality/ui/components/data-table'
import { useResourceTable } from '@virtality/ui/lib/use-resource-table'
import { Plus } from 'lucide-react'
import {
  emailAudienceColumns,
  type EmailAudienceRow,
} from './email-audience-columns'

type EmailAudienceTableProps = {
  audiences: EmailAudienceRow[]
  onSelect: (audienceId: string) => void
  onCompose: () => void
}

/** One searchable table of audiences; a row opens the editor. */
export const EmailAudienceTable = ({
  audiences,
  onSelect,
  onCompose,
}: EmailAudienceTableProps) => {
  const { table, globalFilter, setGlobalFilter } = useResourceTable({
    tableId: 'email-audiences',
    data: audiences,
    columns: emailAudienceColumns,
    getRowId: (audience) => audience.id,
  })

  return (
    <div>
      <p className='text-muted-foreground text-sm'>
        Internal recipient groups. Rules are evaluated at send time.
      </p>
      <DataTableHeader
        table={table}
        globalFilter={globalFilter}
        setGlobalFilter={setGlobalFilter}
      >
        <Button type='button' className='ml-auto' onClick={onCompose}>
          <Plus className='mr-2 size-4' />
          New audience
        </Button>
      </DataTableHeader>
      <DataTableBody
        table={table}
        columns={emailAudienceColumns}
        onRowClick={(audience) => onSelect(audience.id)}
        emptyState={
          audiences.length === 0 ? (
            <EmptyState
              className='rounded-none border-0'
              title='No Audiences yet.'
              description='Create one to pick who receives a draft.'
            />
          ) : (
            <EmptyState
              className='rounded-none border-0'
              title='No Audiences match your search.'
            />
          )
        }
      />
      <DataTableFooter table={table} />
    </div>
  )
}
