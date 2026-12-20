'use client'
import { useState, useEffect } from 'react'
import { Button } from '@virtality/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@virtality/ui/components/card'
import { Mail, CheckCircle2, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import posthog from 'posthog-js'
import { authClient } from '@/auth-client'
import {
  useEntitlementStanding,
  useIsUserVerified,
} from '@virtality/react-query'
import { getConsoleUrl } from '@virtality/shared/types'
import { useClientT } from '@/i18n/use-client-t'
import { EmailNotSentNotice } from './email-not-sent-notice'
import {
  VERIFY_EMAIL_NOT_SENT_PARAM,
  verifyEmailHref,
} from '@/lib/verify-email-href'

const COOKIE_NAME = 'verification_time'

const baseURL = getConsoleUrl()

const VerifyEmail = ({ remainingTime }: { remainingTime?: number }) => {
  const router = useRouter()
  const { t } = useClientT('auth')
  const searchParams = useSearchParams()
  const email = searchParams.get('email')
  // Sign-up created the account, but the email didn't go out: offer Send
  // straight away instead of a countdown.
  const [notSent, setNotSent] = useState(
    searchParams.has(VERIFY_EMAIL_NOT_SENT_PARAM),
  )
  const [countdown, setCountdown] = useState(
    notSent ? 0 : (remainingTime ?? 60),
  )
  const [canResend, setCanResend] = useState(
    notSent || (!remainingTime && countdown <= 0) || remainingTime === 0,
  )
  const [isResending, setIsResending] = useState(false)

  const { data: isVerified } = useIsUserVerified({ email })
  const entitlementStanding = useEntitlementStanding()

  useEffect(() => {
    if (!remainingTime && !notSent) setVerificationCookie()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (isVerified) {
      void entitlementStanding.refetch()
      posthog.reloadFeatureFlags()
      router.push('/')
      return
    }

    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown((c) => c - 1), 1000)
      return () => clearTimeout(timer)
    } else {
      setCanResend(true)
    }
  }, [countdown, isVerified, router, entitlementStanding.refetch])

  const setVerificationCookie = () => {
    const now = Date.now()
    document.cookie = `${COOKIE_NAME}=${now}; path=/; max-age=60`
  }

  const handleResend = async () => {
    if (!email) return
    setIsResending(true)
    const { error } = await authClient.sendVerificationEmail({
      email,
      callbackURL: `${baseURL}${verifyEmailHref(email)}`,
    })

    if (error) {
      setNotSent(true)
      setIsResending(false)
      return
    }

    // Reset countdown + cookie, and drop "not sent" from the address
    if (notSent) router.replace(verifyEmailHref(email))
    setNotSent(false)
    setCountdown(60)
    setCanResend(false)
    setVerificationCookie()
    setIsResending(false)
  }

  if (isVerified) {
    return (
      <div className='flex min-h-screen items-center justify-center p-4'>
        <Card className='w-full max-w-md'>
          <CardHeader className='space-y-4 text-center'>
            <div className='bg-vital-blue-700/10 mx-auto flex h-16 w-16 items-center justify-center rounded-full'>
              <Loader2 className='text-vital-blue-700 h-8 w-8 animate-spin' />
            </div>
            <div className='space-y-2'>
              <CardTitle className='text-2xl font-semibold text-balance'>
                {t('verifyEmail.verifiedTitle')}
              </CardTitle>
              <CardDescription className='text-base text-pretty'>
                {t('verifyEmail.redirecting')}
              </CardDescription>
            </div>
          </CardHeader>
        </Card>
      </div>
    )
  }

  return (
    <div className='flex min-h-screen items-center justify-center p-4'>
      <Card className='w-full max-w-md'>
        <CardHeader className='space-y-4 text-center'>
          <div className='bg-vital-blue-700/10 mx-auto flex h-16 w-16 items-center justify-center rounded-full'>
            <Mail className='text-vital-blue-700 h-8 w-8' />
          </div>
          <div className='space-y-2'>
            <CardTitle className='text-2xl font-semibold text-balance'>
              {notSent ? t('verifyEmail.notSentTitle') : t('verifyEmail.title')}
            </CardTitle>
            <CardDescription className='text-base text-pretty'>
              {notSent ? t('verifyEmail.notSentTo') : t('verifyEmail.sentTo')}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className='space-y-6'>
          <div className='text-center'>
            <p className='ph-sensitive text-foreground font-medium'>{email}</p>
          </div>

          <div className='space-y-4'>
            {notSent ? (
              <EmailNotSentNotice
                message={t('verifyEmail.notSentInstructions')}
              />
            ) : (
              <div className='bg-muted/50 flex items-start gap-3 rounded-lg p-4'>
                <CheckCircle2 className='text-vital-blue-700 mt-0.5 size-5 shrink-0' />
                <p className='text-muted-foreground text-sm leading-relaxed'>
                  {t('verifyEmail.instructions')}
                </p>
              </div>
            )}

            <div className='pt-2'>
              <Button
                onClick={handleResend}
                disabled={!canResend || isResending}
                variant='primary'
                className='w-full'
                size='lg'
              >
                {isResending
                  ? t('verifyEmail.sending')
                  : notSent
                    ? t('verifyEmail.send')
                    : canResend
                      ? t('verifyEmail.resend')
                      : t('verifyEmail.resendIn', { seconds: countdown })}
              </Button>
            </div>

            <p className='text-muted-foreground text-center text-xs'>
              {t('verifyEmail.wrongEmail')}{' '}
              <Button asChild variant='link'>
                <Link
                  href='/'
                  className='text-vital-blue-700 p-0! hover:underline'
                >
                  {t('verifyEmail.goBack')}
                </Link>
              </Button>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default VerifyEmail
