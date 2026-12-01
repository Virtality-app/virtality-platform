'use client'

import EmptyState from '@/components/shared/empty-state'
import ErrorState from '@/components/shared/error-state'
import type { SessionLogRow } from '@/lib/dashboard-types'
import { cn } from '@/lib/utils'
import type { OnChangeFn, PaginationState } from '@tanstack/react-table'
import {
  DataTableBody,
  DataTableFooter,
} from '@virtality/ui/components/data-table'
import { useResourceTable } from '@virtality/ui/lib/use-resource-table'
import { sessionLogColumns } from './session-log-columns'

type SessionLogTableProps = {
  /** One page of sessions; `total` counts every session that matches. */
  rows: SessionLogRow[]
  total: number
  pagination: PaginationState
  onPaginationChange: OnChangeFn<PaginationState>
  isLoading: boolean
  /** A new page or filter is loading; the old page stays, dimmed. */
  isFetching: boolean
  error: unknown
  onRetry: () => void
  isRetrying: boolean
}

export function SessionLogTable({
  rows,
  total,
  pagination,
  onPaginationChange,
  isLoading,
  isFetching,
  error,
  onRetry,
  isRetrying,
}: SessionLogTableProps) {
  const { table } = useResourceTable({
    tableId: 'session-log',
    data: rows,
    columns: sessionLogColumns,
    getRowId: (row) => row.id,
    serverPagination: { pagination, onPaginationChange, rowCount: total },
  })

  return (
    <div>
      <DataTableBody
        table={table}
        columns={sessionLogColumns}
        className={cn(
          'transition-opacity',
          isFetching && !isLoading && 'opacity-60',
        )}
        isLoading={isLoading}
        errorState={
          error ? (
            <ErrorState
              className='rounded-none border-0'
              title="Couldn't load session data."
              error={error}
              onRetry={onRetry}
              isRetrying={isRetrying}
            />
          ) : undefined
        }
        emptyState={
          <EmptyState
            className='rounded-none border-0'
            title='No sessions match these filters.'
            description='Widen the date range or clear a filter.'
          />
        }
      />
      <DataTableFooter table={table} />
    </div>
  )
}
