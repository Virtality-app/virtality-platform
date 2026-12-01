'use client'

import {
  type ColumnDef,
  type ColumnFiltersState,
  type OnChangeFn,
  type PaginationState,
  type SortingState,
  type TableOptions,
  useReactTable,
  type VisibilityState,
} from '@tanstack/react-table'
import { tableDefaults } from '@virtality/ui/lib/table-defaults'
import { usePersistedPageSize } from '@virtality/ui/lib/use-persisted-page-size'
import { useState } from 'react'

type UseResourceTableOptions<TData> = {
  /** Stable per-table id; keys the remembered rows-per-page choice in localStorage. */
  tableId: string
  data: TData[]
  columns: ColumnDef<TData, unknown>[]
  enableColumnFilters?: boolean
  /** Stable row ids so selection survives deletes/inserts (defaults to row index). */
  getRowId?: TableOptions<TData>['getRowId']
  meta?: TableOptions<TData>['meta']
  /** Search text the table opens with, e.g. from a `?search=` link. */
  initialGlobalFilter?: string
  /**
   * The server pages, filters and orders the rows; `data` is one page.
   * The table shows `rowCount` and reports page changes through
   * `onPaginationChange` instead of paging `data` itself.
   */
  serverPagination?: {
    pagination: PaginationState
    onPaginationChange: OnChangeFn<PaginationState>
    rowCount: number
  }
}

export function useResourceTable<TData>({
  tableId,
  data,
  columns,
  enableColumnFilters = false,
  getRowId,
  meta,
  initialGlobalFilter = '',
  serverPagination,
}: UseResourceTableOptions<TData>) {
  'use no memo'
  const [sorting, setSorting] = useState<SortingState>([])
  const [globalFilter, setGlobalFilter] = useState(initialGlobalFilter)
  const [rowSelection, setRowSelection] = useState({})
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const persisted = usePersistedPageSize(tableId)
  const pagination = serverPagination?.pagination ?? persisted.pagination
  const onPaginationChange =
    serverPagination?.onPaginationChange ?? persisted.onPaginationChange

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    ...tableDefaults.models,
    state: {
      sorting,
      globalFilter,
      rowSelection,
      columnVisibility,
      pagination,
      ...(enableColumnFilters ? { columnFilters } : {}),
    },
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    onGlobalFilterChange: setGlobalFilter,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange,
    ...(enableColumnFilters ? { onColumnFiltersChange: setColumnFilters } : {}),
    ...(serverPagination
      ? {
          manualPagination: true,
          manualFiltering: true,
          manualSorting: true,
          rowCount: serverPagination.rowCount,
        }
      : {}),
    ...(getRowId ? { getRowId } : {}),
    ...(meta ? { meta } : {}),
  })

  return {
    table,
    globalFilter,
    setGlobalFilter,
    setColumnFilters,
    rowSelection,
    setRowSelection,
  }
}
