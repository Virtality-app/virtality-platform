import { APIError } from 'better-auth/api'
import { VERIFICATION_EMAIL_NOT_SENT } from '@virtality/shared/types'

/**
 * The auth library catches errors from `sendVerificationEmail` and still
 * answers sign-up and Resend with success. The sender records a failure
 * here, against the incoming request, and the after hook turns it into an
 * error the person sees. Calls from server code have no request, so they
 * record nothing.
 */
const failedRequests = new WeakSet<Request>()

/** Paths whose success means "we sent you a verification email". */
const VERIFICATION_EMAIL_PATHS = new Set([
  '/sign-up/email',
  '/send-verification-email',
])

export function recordVerificationEmailFailure(request: Request | undefined) {
  if (request) failedRequests.add(request)
}

/**
 * Throws in place of a success response when this request's verification
 * email failed. Sign-up keeps the account it created: the person sends the
 * email again from the verify-email page.
 */
export function assertVerificationEmailSent(ctx: {
  path: string
  request?: Request
  context: { returned?: unknown }
}) {
  if (!VERIFICATION_EMAIL_PATHS.has(ctx.path)) return
  if (!ctx.request || !failedRequests.has(ctx.request)) return
  if (ctx.context.returned instanceof APIError) return

  throw new APIError('BAD_GATEWAY', {
    code: VERIFICATION_EMAIL_NOT_SENT,
    message:
      ctx.path === '/sign-up/email'
        ? 'Your account was created, but the verification email could not be sent.'
        : 'The verification email could not be sent.',
  })
}
