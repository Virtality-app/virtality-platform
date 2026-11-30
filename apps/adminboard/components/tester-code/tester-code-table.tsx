'use client'

import EmptyState from '@/components/shared/empty-state'
import ErrorState from '@/components/shared/error-state'
import {
  DataTableBody,
  DataTableFooter,
  DataTableHeader,
} from '@virtality/ui/components/data-table'
import { PlusSquare } from 'lucide-react'
import { notify } from '@/lib/notify'
import { useCreateTesterCode, useTesterCodes } from '@virtality/react-query'
import { columns } from '@/components/tester-code/columns'
import { Button } from '@/components/ui/button'
import { useResourceTable } from '@virtality/ui/lib/use-resource-table'

const TesterCodeTable = () => {
  const { data, isPending, isError, error, refetch, isRefetching } =
    useTesterCodes()
  const { mutate: createTesterCode, isPending: isGenerating } =
    useCreateTesterCode()
  const { table, globalFilter, setGlobalFilter } = useResourceTable({
    tableId: 'tester-codes',
    data: data ?? [],
    columns,
    getRowId: (row) => String(row.id),
  })

  const handleGenerate = () => {
    createTesterCode(undefined, {
      onSuccess: () => {
        notify.success('Tester code generated successfully')
      },
      onError: (error) => {
        notify.error('Failed to generate tester code')
        console.error(error)
      },
    })
  }

  return (
    <div>
      <DataTableHeader
        table={table}
        globalFilter={globalFilter}
        setGlobalFilter={setGlobalFilter}
      >
        <Button
          variant='primary'
          className='ml-auto flex items-center'
          onClick={handleGenerate}
          disabled={isGenerating}
        >
          <PlusSquare />
          {isGenerating ? 'Generating...' : 'Generate'}
        </Button>
      </DataTableHeader>
      <DataTableBody
        table={table}
        columns={columns}
        isLoading={isPending}
        errorState={
          isError ? (
            <ErrorState
              className='rounded-none border-0'
              title="Couldn't load Tester Codes."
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
              title='No Tester Codes yet.'
              description='Generate one to give a tester access at sign-up.'
            />
          ) : (
            <EmptyState
              className='rounded-none border-0'
              title='No Tester Codes match your search or filters.'
            />
          )
        }
      />
      <DataTableFooter table={table} />
    </div>
  )
}

export default TesterCodeTable
