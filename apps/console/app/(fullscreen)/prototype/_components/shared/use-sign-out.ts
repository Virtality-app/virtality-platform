// PROTOTYPE: throwaway. The same steps as `components/layout/avatar.tsx`.
import { useRouter } from 'next/navigation'
import posthog from 'posthog-js'
import { authClient } from '@/auth-client'
import { finalizeConsoleSession } from '@/hooks/analytics/use-console-session-tracking'

export function useSignOut() {
  const router = useRouter()
  return async () => {
    const consent = posthog.get_explicit_consent_status()
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          finalizeConsoleSession('manual')
          posthog.reset()
          if (consent === 'granted') posthog.opt_in_capturing()
          if (consent === 'denied') posthog.opt_out_capturing()
          router.push('/sign-in')
        },
      },
    })
  }
}
