type FailableQuery = {
  isError: boolean
  error: unknown
  refetch: () => unknown
  isRefetching: boolean
}

/** A failed query, as ErrorState needs it: what went wrong and how to retry. */
export type QueryFailure = {
  error: unknown
  retry: () => void
  isRetrying: boolean
}

/** The query's failure, or null when it has not failed. */
export function toQueryFailure(query: FailableQuery): QueryFailure | null {
  if (!query.isError) {
    return null
  }

  return {
    error: query.error,
    retry: () => void query.refetch(),
    isRetrying: query.isRefetching,
  }
}
