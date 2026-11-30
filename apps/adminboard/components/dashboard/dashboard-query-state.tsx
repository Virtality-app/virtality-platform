import ContentSkeleton from '@/components/shared/content-skeleton'
import ErrorState from '@/components/shared/error-state'
import type { ReactNode } from 'react'

type DashboardQueryStateProps<T> = {
  data: T | undefined
  isLoading: boolean
  isError: boolean
  error?: unknown
  refetch?: () => unknown
  isRefetching?: boolean
  children: (data: T) => ReactNode
}

export function DashboardQueryState<T>({
  data,
  isLoading,
  isError,
  error,
  refetch,
  isRefetching,
  children,
}: DashboardQueryStateProps<T>) {
  if (isError) {
    return (
      <ErrorState
        title="Couldn't load session data."
        error={error}
        onRetry={refetch ? () => void refetch() : undefined}
        isRetrying={isRefetching}
      />
    )
  }

  if (isLoading || data === undefined) {
    return <ContentSkeleton variant='cards' />
  }

  return <>{children(data)}</>
}
