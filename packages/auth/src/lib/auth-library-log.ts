import { APIError } from 'better-auth/api'
import { authLogger, billingLogger } from './loggers.ts'

type LibraryLevel = 'debug' | 'info' | 'warn' | 'error'

// What Better Auth logs for a mistyped email address or password.
const WRONG_CREDENTIALS = [
  'User not found',
  'Invalid password',
  'Password not found',
  'Credential account not found',
]

/**
 * Better Auth throws an APIError with a 4xx status to refuse a request. Stripe's
 * errors have a 4xx status too, but for us those are failures.
 */
function isRefusal(error: Error) {
  return error instanceof APIError && error.statusCode < 500
}

/**
 * Receives what Better Auth and its Stripe plugin log, which otherwise only
 * reaches the container's output. Other arguments are dropped: they hold
 * email addresses and phone numbers.
 *
 * Better Auth uses `error` for a wrong password too, so a line counts as one
 * only when it carries an unexpected error.
 */
export function logAuthLibrary(
  level: LibraryLevel,
  message: unknown,
  ...details: unknown[]
) {
  const error = [message, ...details].find((item) => item instanceof Error)
  const text = typeof message === 'string' && message ? message : undefined

  if (text?.startsWith('Stripe webhook')) {
    // The plugin catches webhook failures and answers 200, so Stripe doesn't
    // retry: this line is the only sign that an event was lost.
    const failed = level === 'error'
    billingLogger[failed ? 'error' : level](
      failed
        ? 'billing.stripe_webhook.failed'
        : 'billing.stripe_webhook.reported',
      { detail: text, error },
      text,
    )
    return
  }

  if (level === 'error' && error && !isRefusal(error)) {
    authLogger.error('auth.request.failed', { detail: text, error }, text)
    return
  }
  if (text && WRONG_CREDENTIALS.includes(text)) {
    authLogger.info('auth.sign_in.refused', { detail: text })
    return
  }
  authLogger[level === 'error' ? 'warn' : level](
    'auth.request.reported',
    { detail: text, error },
    text,
  )
}
