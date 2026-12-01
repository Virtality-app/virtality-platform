import type { OnChangeFn, PaginationState } from '@tanstack/react-table'
import { usePersistedPageSize } from '@virtality/ui/lib/use-persisted-page-size'

export const SESSION_LOG_PAGE_SIZE = 25

/**
 * Server-side pages for the session log. The page lives with the filters,
 * which reset it; the page size is remembered like every other table's.
 * Pages are 1-based for the API and 0-based for the table.
 */
export function useSessionLogPagination(
  page: number,
  setPage: (page: number) => void,
) {
  const persisted = usePersistedPageSize('session-log', SESSION_LOG_PAGE_SIZE)
  const pageSize = persisted.pagination.pageSize
  const pagination: PaginationState = { pageIndex: page - 1, pageSize }

  const onPaginationChange: OnChangeFn<PaginationState> = (updater) => {
    const next = typeof updater === 'function' ? updater(pagination) : updater
    if (next.pageSize !== pageSize) {
      persisted.onPaginationChange({ pageIndex: 0, pageSize: next.pageSize })
      setPage(1)
      return
    }
    setPage(next.pageIndex + 1)
  }

  return { pageSize, pagination, onPaginationChange }
}
