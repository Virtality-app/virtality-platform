'use client'

import { ErrorDisplay } from '@/components/feedback/error-display'
import { isTrialRedeemWaitlistRedirect } from '@virtality/shared/utils'
import { useSearchParams } from 'next/navigation'
import { useEffect } from 'react'
import { useClientT } from '@/i18n/use-client-t'
import { WAITLIST_URL } from '@/lib/waitlist-url'

const ErrorPage = () => {
  const { t } = useClientT('home')
  const message = useSearchParams().get('message')

  useEffect(() => {
    if (isTrialRedeemWaitlistRedirect(message)) {
      window.location.assign(WAITLIST_URL)
    }
  }, [message])

  if (isTrialRedeemWaitlistRedirect(message)) {
    return null
  }

  return (
    <ErrorDisplay
      variant='page'
      title={t('error.title')}
      message={message ?? t('error.unknown')}
    />
  )
}

export default ErrorPage
