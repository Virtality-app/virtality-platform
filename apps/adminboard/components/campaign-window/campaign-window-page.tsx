'use client'

import ContentSkeleton from '@/components/shared/content-skeleton'
import ErrorState from '@/components/shared/error-state'
import { toQueryFailure } from '@/lib/query-failure'
import { useCampaignWindow } from '@virtality/react-query'
import {
  CAMPAIGN_WINDOW_LIFECYCLE_LABELS,
  formatCampaignAttachingStatus,
  formatCampaignCouponHealthLabel,
} from '@/lib/campaign-window'
import { CampaignWindowForm } from './campaign-window-form'

export function CampaignWindowPage() {
  const windowQuery = useCampaignWindow()
  const { data, isPending } = windowQuery
  const failure = toQueryFailure(windowQuery)
  const canClose = data?.lifecycle === 'scheduled' || data?.lifecycle === 'live'
  const lifecycleLabel =
    CAMPAIGN_WINDOW_LIFECYCLE_LABELS[data?.lifecycle ?? 'none']
  const couponHealthLabel = formatCampaignCouponHealthLabel(
    Boolean(data?.window),
    data?.couponHealth ?? 'deleted',
  )
  const attachingLabel = data
    ? formatCampaignAttachingStatus(data.attaching)
    : ''

  if (isPending) {
    return <ContentSkeleton variant='form' count={3} />
  }

  if (failure) {
    return (
      <ErrorState
        title="Couldn't load the Campaign Window."
        error={failure.error}
        onRetry={failure.retry}
        isRetrying={failure.isRetrying}
      />
    )
  }

  return (
    <div className='flex flex-col gap-6'>
      <div className='bg-muted/40 grid gap-2 rounded-lg p-4 text-sm'>
        <p>
          Status: <span className='font-medium'>{lifecycleLabel}</span>
        </p>
        <p>
          Coupon health:{' '}
          <span className='font-medium'>{couponHealthLabel}</span>
        </p>
        <p>
          Checkout: <span className='font-medium'>{attachingLabel}</span>
        </p>
      </div>

      <CampaignWindowForm saved={data?.window ?? null} canClose={canClose} />
    </div>
  )
}
