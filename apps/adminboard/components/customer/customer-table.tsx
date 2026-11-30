'use client'

import EmptyState from '@/components/shared/empty-state'
import ErrorState from '@/components/shared/error-state'
import { createCustomerColumns } from '@/components/customer/customer-columns'
import { CustomerTableFilters } from '@/components/customer/customer-table-filters'
import {
  buildCustomerColumnFilters,
  EMPTY_CUSTOMER_TABLE_FILTERS,
  type CustomerTableFilters as Filters,
} from '@/lib/customer-table-filters'
import {
  DataTableBody,
  DataTableFooter,
  DataTableHeader,
} from '@virtality/ui/components/data-table'
import { useAdminCustomers } from '@virtality/react-query'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { useResourceTable } from '@virtality/ui/lib/use-resource-table'

export function CustomerTable() {
  const router = useRouter()
  const { data, isPending, isError, error, refetch, isRefetching } =
    useAdminCustomers()
  // One clock per table mount so every Trial cell agrees on "today".
  const columns = useMemo(() => createCustomerColumns(new Date()), [])
  const [filters, setFilters] = useState<Filters>(EMPTY_CUSTOMER_TABLE_FILTERS)
  const { table, globalFilter, setGlobalFilter, setColumnFilters } =
    useResourceTable({
      tableId: 'customers',
      data: data ?? [],
      columns,
      getRowId: (row) => row.userId,
      enableColumnFilters: true,
    })

  const applyFilters = (next: Filters) => {
    setFilters(next)
    setColumnFilters(buildCustomerColumnFilters(next))
  }

  return (
    <div className='grid gap-4'>
      <DataTableHeader
        table={table}
        globalFilter={globalFilter}
        setGlobalFilter={setGlobalFilter}
        filters={
          <CustomerTableFilters
            value={filters}
            onChange={applyFilters}
            onReset={() => applyFilters(EMPTY_CUSTOMER_TABLE_FILTERS)}
          />
        }
      />
      <DataTableBody
        table={table}
        columns={columns}
        rowNavigation={(userId) => {
          router.push(`/customers/${userId}`)
        }}
        isLoading={isPending}
        errorState={
          isError ? (
            <ErrorState
              className='rounded-none border-0'
              title="Couldn't load customers."
              error={error}
              onRetry={() => void refetch()}
              isRetrying={isRefetching}
            />
          ) : undefined
        }
        emptyState={
          (data?.length ?? 0) === 0 ? (
            <EmptyState
              className='rounded-none border-0'
              title='No customers yet.'
              description='Clinicians appear here once they sign up.'
            />
          ) : (
            <EmptyState
              className='rounded-none border-0'
              title='No customers match your search or filters.'
            />
          )
        }
      />
      <DataTableFooter table={table} />
    </div>
  )
}
