import type { AppLogger } from './index.js'

type RequestInfo = { path: string; method: string }
type ErrorContext = { routePath: string; routeType: string }

/**
 * Logs what a Next.js page, route handler, server action or proxy threw. Call
 * it from `onRequestError` in the app's `instrumentation.ts`.
 */
export function logNextRequestError(
  logger: Pick<AppLogger, 'error'>,
  event: string,
  error: unknown,
  request: RequestInfo,
  context: ErrorContext,
) {
  logger.error(event, {
    method: request.method,
    // The query can hold a password-reset token.
    path: request.path.split('?')[0],
    route: context.routePath,
    routeType: context.routeType,
    // Matches the digest Next shows in the browser.
    digest:
      typeof error === 'object' && error !== null && 'digest' in error
        ? error.digest
        : undefined,
    error,
  })
}
