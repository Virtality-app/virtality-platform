'use client'

import EmptyState from '@/components/shared/empty-state'
import { Button } from '@/components/ui/button'
import {
  buildEmailListItems,
  matchesEmailListFilter,
  type EmailListFilter,
} from '@/lib/email-list-items'
import {
  DataTableBody,
  DataTableFooter,
  DataTableHeader,
} from '@virtality/ui/components/data-table'
import { useResourceTable } from '@virtality/ui/lib/use-resource-table'
import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { createEmailListColumns } from './email-list-columns'
import { EmailListFilterTabs } from './email-list-filter-tabs'
import type { EmailLayoutProps } from './email-selection'

/** One filterable table of drafts, archived drafts and sent records. */
export const EmailTable = ({
  drafts,
  archivedDrafts,
  sentRecords,
  onSelect,
  onCreateDraft,
  isCreatingDraft,
  onRestoreDraft,
  isRestoringDraft,
}: EmailLayoutProps) => {
  const [filter, setFilter] = useState<EmailListFilter>('all')
  const items = useMemo(
    () => buildEmailListItems({ drafts, archivedDrafts, sentRecords }),
    [drafts, archivedDrafts, sentRecords],
  )
  const visible = useMemo(
    () => items.filter((item) => matchesEmailListFilter(item, filter)),
    [items, filter],
  )
  const columns = useMemo(
    () => createEmailListColumns({ onRestoreDraft, isRestoringDraft }),
    [onRestoreDraft, isRestoringDraft],
  )
  const { table, globalFilter, setGlobalFilter } = useResourceTable({
    tableId: 'admin-emails',
    data: visible,
    columns,
    getRowId: (item) => `${item.kind}:${item.id}`,
  })

  const counts: Record<EmailListFilter, number> = {
    all: items.length,
    drafts: items.filter((item) => matchesEmailListFilter(item, 'drafts'))
      .length,
    sent: sentRecords.length,
    archived: archivedDrafts.length,
  }

  return (
    <div>
      <DataTableHeader
        table={table}
        globalFilter={globalFilter}
        setGlobalFilter={setGlobalFilter}
        filters={
          <EmailListFilterTabs
            value={filter}
            counts={counts}
            onChange={setFilter}
          />
        }
      >
        <Button
          type='button'
          className='ml-auto'
          onClick={onCreateDraft}
          disabled={isCreatingDraft}
        >
          <Plus className='mr-2 size-4' />
          New draft
        </Button>
      </DataTableHeader>
      <DataTableBody
        table={table}
        columns={columns}
        onRowClick={(item) => onSelect({ kind: item.kind, id: item.id })}
        emptyState={
          items.length === 0 ? (
            <EmptyState
              className='rounded-none border-0'
              title='No emails yet.'
              description='Start a new draft to write one.'
            />
          ) : (
            <EmptyState
              className='rounded-none border-0'
              title='No emails match.'
              description='Change the filter or search, or start a new draft.'
            />
          )
        }
      />
      <DataTableFooter table={table} />
    </div>
  )
}
