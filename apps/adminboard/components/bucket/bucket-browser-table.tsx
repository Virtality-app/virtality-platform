'use client'

import EmptyState from '@/components/shared/empty-state'
import ErrorState from '@/components/shared/error-state'
import type { BucketFolderRow, BucketObjectRow } from '@virtality/shared/utils'
import {
  DataTableBody,
  DataTableFooter,
  DataTableHeader,
} from '@virtality/ui/components/data-table'
import { useResourceTable } from '@virtality/ui/lib/use-resource-table'
import { useMemo, type ReactNode } from 'react'
import {
  createBucketBrowserColumns,
  type BucketBrowserActions,
} from './bucket-browser-columns'
import { toBucketBrowserRows } from './bucket-browser-row'

type BucketBrowserTableProps = BucketBrowserActions & {
  isLoading: boolean
  error: unknown
  onRetry: () => void
  isRetrying: boolean
  folders: BucketFolderRow[]
  objects: BucketObjectRow[]
  onOpenFolder: (prefix: string) => void
  /** Buttons beside the search box, such as Upload. */
  actions?: ReactNode
}

/**
 * Folders and objects in one location. Mount it with `key={prefix}` so
 * search and page start over in each folder.
 */
export function BucketBrowserTable({
  isLoading,
  error,
  onRetry,
  isRetrying,
  folders,
  objects,
  onOpenFolder,
  actions,
  ...rowActions
}: BucketBrowserTableProps) {
  const rows = useMemo(
    () => toBucketBrowserRows(folders, objects),
    [folders, objects],
  )
  const columns = createBucketBrowserColumns(rowActions)
  const { table, globalFilter, setGlobalFilter } = useResourceTable({
    tableId: 'bucket-browser',
    data: rows,
    columns,
    getRowId: (row) => row.id,
  })

  return (
    <div className='min-w-0'>
      <DataTableHeader
        table={table}
        globalFilter={globalFilter}
        setGlobalFilter={setGlobalFilter}
      >
        {actions}
      </DataTableHeader>
      <DataTableBody
        table={table}
        columns={columns}
        isLoading={isLoading && rows.length === 0}
        onRowClick={(row) => {
          if (row.kind === 'folder') onOpenFolder(row.folder.prefix)
        }}
        isRowClickable={(row) => row.kind === 'folder'}
        errorState={
          error ? (
            <ErrorState
              className='rounded-none border-0'
              title="Couldn't load bucket objects."
              error={error}
              onRetry={onRetry}
              isRetrying={isRetrying}
            />
          ) : undefined
        }
        emptyState={
          rows.length === 0 ? (
            <EmptyState
              className='rounded-none border-0'
              title='This folder is empty.'
              description='Upload files here, or go back to another folder.'
            />
          ) : (
            <EmptyState
              className='rounded-none border-0'
              title='Nothing in this folder matches your search.'
            />
          )
        }
      />
      <DataTableFooter table={table} />
    </div>
  )
}
