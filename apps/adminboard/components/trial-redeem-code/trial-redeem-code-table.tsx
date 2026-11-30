'use client'

import EmptyState from '@/components/shared/empty-state'
import ErrorState from '@/components/shared/error-state'
import {
  DataTableBody,
  DataTableFooter,
  DataTableHeader,
} from '@virtality/ui/components/data-table'
import { PlusSquare } from 'lucide-react'
import { useState } from 'react'
import { useTrialRedeemCodes } from '@virtality/react-query'
import {
  TRIAL_REDEEM_DISPLAY_STATUS_LABELS,
  TRIAL_REDEEM_DISPLAY_STATUSES,
  type TrialRedeemDisplayStatus,
} from '@virtality/shared/utils'
import { columns } from '@/components/trial-redeem-code/columns'
import { CreateTrialRedeemCodeDialog } from '@/components/trial-redeem-code/create-trial-redeem-code-dialog'
import { Button } from '@/components/ui/button'
import FilterBadge from '@/components/ui/filter-badge'
import { useResourceTable } from '@virtality/ui/lib/use-resource-table'

type TrialRedeemCodeTableProps = {
  /** Search text the table opens with. */
  initialSearch?: string
}

const TrialRedeemCodeTable = ({ initialSearch }: TrialRedeemCodeTableProps) => {
  const [createOpen, setCreateOpen] = useState(false)
  const [selectedStatuses, setSelectedStatuses] = useState<
    TrialRedeemDisplayStatus[]
  >([])
  const { data, isPending, isError, error, refetch, isRefetching } =
    useTrialRedeemCodes()
  const { table, globalFilter, setGlobalFilter, setColumnFilters } =
    useResourceTable({
      tableId: 'trial-redeem-codes',
      data: data ?? [],
      columns,
      getRowId: (row) => String(row.id),
      enableColumnFilters: true,
      initialGlobalFilter: initialSearch,
    })

  const toggleStatus = (status: TrialRedeemDisplayStatus) => {
    const next = selectedStatuses.includes(status)
      ? selectedStatuses.filter((value) => value !== status)
      : [...selectedStatuses, status]

    setSelectedStatuses(next)
    setColumnFilters(
      next.length > 0 ? [{ id: 'displayStatus', value: next }] : [],
    )
  }

  return (
    <div>
      <DataTableHeader
        table={table}
        globalFilter={globalFilter}
        setGlobalFilter={setGlobalFilter}
        filters={
          <div className='flex flex-wrap items-center gap-2'>
            {TRIAL_REDEEM_DISPLAY_STATUSES.map((status) => (
              <FilterBadge
                key={status}
                name={TRIAL_REDEEM_DISPLAY_STATUS_LABELS[status]}
                checked={selectedStatuses.includes(status)}
                onClick={() => toggleStatus(status)}
              />
            ))}
          </div>
        }
      >
        <Button
          variant='primary'
          className='ml-auto flex items-center'
          onClick={() => setCreateOpen(true)}
        >
          <PlusSquare />
          Create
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
              title="Couldn't load Access Codes."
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
              title='No Access Codes yet.'
              description='Create one to give a clinician Free or Trial access at sign-up.'
            />
          ) : (
            <EmptyState
              className='rounded-none border-0'
              title='No Access Codes match your search or filters.'
            />
          )
        }
      />
      <DataTableFooter table={table} />
      <CreateTrialRedeemCodeDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
      />
    </div>
  )
}

export default TrialRedeemCodeTable
