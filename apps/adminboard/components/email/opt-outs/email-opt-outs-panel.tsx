'use client'

import ContentSkeleton from '@/components/shared/content-skeleton'
import ErrorState from '@/components/shared/error-state'
import { toQueryFailure } from '@/lib/query-failure'
import { useEmailOptOuts } from '@virtality/react-query'
import { EmailOptOutTable } from './email-opt-out-table'
import { RecordEmailOptOutDialog } from './record-email-opt-out-dialog'

export const EmailOptOutsPanel = () => {
  const optOutsQuery = useEmailOptOuts()
  const { data: optOuts, isLoading } = optOutsQuery
  const failure = toQueryFailure(optOutsQuery)

  if (isLoading) {
    return <ContentSkeleton variant='list' count={4} />
  }

  if (failure) {
    return (
      <ErrorState
        title="Couldn't load Opt-outs."
        error={failure.error}
        onRetry={failure.retry}
        isRetrying={failure.isRetrying}
      />
    )
  }

  return (
    <div className='space-y-3'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <p className='text-muted-foreground text-sm'>
          Enforced at Final Send for every recipient, however they reached the
          draft.
        </p>
        <RecordEmailOptOutDialog />
      </div>
      <EmailOptOutTable optOuts={optOuts ?? []} />
    </div>
  )
}
