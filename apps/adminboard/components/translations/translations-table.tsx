'use client'

import EmptyState from '@/components/shared/empty-state'
import ErrorState from '@/components/shared/error-state'
import { useTranslations } from '@virtality/react-query'
import type { TranslationStatus } from '@virtality/shared/utils'
import {
  DataTableBody,
  DataTableFooter,
  DataTableHeader,
} from '@virtality/ui/components/data-table'
import { useResourceTable } from '@virtality/ui/lib/use-resource-table'
import { useEffect, useMemo, useState } from 'react'
import { columns } from '@/components/translations/columns'
import FilterBadge from '@/components/ui/filter-badge'
import { toggleListValue } from '@/lib/table-value-filters'
import {
  buildTranslationColumnFilters,
  buildTranslationRows,
  distinctNamespaces,
  TRANSLATION_STATUSES,
  TRANSLATION_STATUS_LABELS,
} from '@/lib/translation-rows'

const TranslationsTable = () => {
  const { data, isPending, isError, error, refetch, isRefetching } =
    useTranslations()
  const rows = useMemo(() => buildTranslationRows(data ?? []), [data])
  const namespaces = useMemo(() => distinctNamespaces(rows), [rows])
  const [selectedNamespaces, setSelectedNamespaces] = useState<string[]>([])
  const [selectedStatuses, setSelectedStatuses] = useState<TranslationStatus[]>(
    [],
  )
  const { table, globalFilter, setGlobalFilter, setColumnFilters } =
    useResourceTable({
      tableId: 'translations',
      data: rows,
      columns,
      getRowId: (row) => row.id,
      enableColumnFilters: true,
    })

  useEffect(() => {
    setColumnFilters(
      buildTranslationColumnFilters(selectedNamespaces, selectedStatuses),
    )
    table.setPageIndex(0)
  }, [selectedNamespaces, selectedStatuses, setColumnFilters, table])

  return (
    <div>
      <DataTableHeader
        table={table}
        globalFilter={globalFilter}
        setGlobalFilter={setGlobalFilter}
        filters={
          <div className='flex flex-wrap items-center gap-2'>
            {TRANSLATION_STATUSES.map((status) => (
              <FilterBadge
                key={status}
                name={TRANSLATION_STATUS_LABELS[status]}
                checked={selectedStatuses.includes(status)}
                onClick={() =>
                  setSelectedStatuses(
                    toggleListValue(
                      selectedStatuses,
                      status,
                    ) as TranslationStatus[],
                  )
                }
              />
            ))}
            {namespaces.map((namespace) => (
              <FilterBadge
                key={namespace}
                name={namespace}
                checked={selectedNamespaces.includes(namespace)}
                onClick={() =>
                  setSelectedNamespaces(
                    toggleListValue(selectedNamespaces, namespace),
                  )
                }
              />
            ))}
          </div>
        }
      />
      <DataTableBody
        table={table}
        columns={columns}
        isLoading={isPending}
        errorState={
          isError ? (
            <ErrorState
              className='rounded-none border-0'
              title="Couldn't load translations."
              error={error}
              onRetry={() => void refetch()}
              isRetrying={isRefetching}
            />
          ) : undefined
        }
        emptyState={
          rows.length === 0 ? (
            <EmptyState
              className='rounded-none border-0'
              title='No Console text to translate.'
              description='Keys appear here once the Console code defines them.'
            />
          ) : (
            <EmptyState
              className='rounded-none border-0'
              title='No translations match your search or filters.'
            />
          )
        }
      />
      <DataTableFooter table={table} />
    </div>
  )
}

export default TranslationsTable
