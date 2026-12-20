'use client'

import PageContainer from '@/components/layout/page-container'
import PageHeader from '@/components/layout/page-header'
import ErrorState from '@/components/shared/error-state'
import { useEffect } from 'react'
import { logRenderFailure } from '@/lib/browser-logs'

type RouteErrorProps = {
  error: Error & { digest?: string }
  retry: () => void
}

/** A page that threw while rendering. The sidebar and top bar stay in view. */
const RouteError = ({ error, retry }: RouteErrorProps) => {
  useEffect(() => {
    logRenderFailure(error, 'route')
  }, [error])

  return (
    <PageContainer>
      <PageHeader title='Something went wrong' />
      <ErrorState
        title="This page couldn't load."
        error={error}
        onRetry={retry}
      />
    </PageContainer>
  )
}

export default RouteError
