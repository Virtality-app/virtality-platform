'use client'

import { useSessionLog } from '@virtality/react-query'
import type { DashboardRange } from '@/lib/dashboard-range'
import type { ClinicianActivity } from '@/lib/dashboard-types'
import { SessionTypeLegend } from '../session-type-legend'
import { SessionLogFilters } from './session-log-filters'
import { SessionLogTable } from './session-log-table'
import { useSessionLogFilters } from './use-session-log-filters'
import { useSessionLogPagination } from './use-session-log-pagination'

type SessionsTabProps = {
  range: DashboardRange
  allTime: boolean
  clinicians: ClinicianActivity[]
}

export function SessionsTab({ range, allTime, clinicians }: SessionsTabProps) {
  const filters = useSessionLogFilters()
  const pages = useSessionLogPagination(filters.page, filters.setPage)
  const log = useSessionLog({
    ...range,
    allTime,
    type: filters.type,
    ownerUserId: filters.ownerUserId,
    saved: filters.saved,
    search: filters.debouncedSearch,
    page: filters.page,
    pageSize: pages.pageSize,
  })

  return (
    <div className='flex flex-col gap-4'>
      <SessionLogFilters
        search={filters.search}
        type={filters.type}
        ownerUserId={filters.ownerUserId}
        saved={filters.saved}
        countsByType={log.data?.countsByType}
        savedCounts={log.data?.savedCounts}
        clinicians={clinicians}
        onSearchChange={filters.setSearch}
        onTypeChange={filters.setType}
        onOwnerChange={filters.setOwnerUserId}
        onSavedChange={filters.setSaved}
      />
      <div className='flex flex-wrap items-center justify-between gap-3 px-1'>
        <p className='text-muted-foreground text-sm'>
          Every session started in this period, including ones closed with Don’t
          Save. Duration runs from start to end; a Don’t Save session ends when
          it was discarded.
        </p>
        <SessionTypeLegend />
      </div>
      <SessionLogTable
        rows={log.data?.rows ?? []}
        total={log.data?.total ?? 0}
        pagination={pages.pagination}
        onPaginationChange={pages.onPaginationChange}
        isLoading={log.isPending}
        isFetching={log.isFetching}
        error={log.isError ? log.error : null}
        onRetry={() => void log.refetch()}
        isRetrying={log.isRefetching}
      />
    </div>
  )
}
