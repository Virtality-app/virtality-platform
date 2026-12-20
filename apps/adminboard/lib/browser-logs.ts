import {
  errorAttributes,
  errorStatusOf,
  type ClientLogLevel,
} from '@virtality/react-query/logging'
import { clientLog } from '@/lib/client-log'

const currentPath = () =>
  typeof window === 'undefined' ? undefined : window.location.pathname

/**
 * How bad a failure toast is. The API refusing a request (4xx) is expected
 * now and then, and so is a toast from a check in the browser, which passes
 * no error. Anything else, a 5xx or a failed request, is an error.
 */
export function failureToastLevel(error: unknown): ClientLogLevel {
  if (error === undefined) return 'warn'
  const status = errorStatusOf(error)
  if (status === 401) return 'info'
  if (status !== undefined && status < 500) return 'warn'
  return 'error'
}

/**
 * Logs a failure toast as `adminboard.action.failed`, or
 * `adminboard.action.rejected` when the request was refused. `message` is
 * the toast's title, which names the object and the outcome. It goes in
 * `toastTitle`: the logger keeps `message` for the event name.
 */
export function logFailureToast(message: string, error?: unknown) {
  const level = failureToastLevel(error)
  clientLog[level](
    level === 'error'
      ? 'adminboard.action.failed'
      : 'adminboard.action.rejected',
    {
      toastTitle: message,
      path: currentPath(),
      ...(error === undefined ? {} : errorAttributes(error)),
    },
  )
}

/**
 * Logs a page that threw while rendering. `boundary` is `route` for
 * `app/error.tsx`, `root` for `app/global-error.tsx`. `digest` matches the
 * server's log line when a Server Component threw.
 */
export function logRenderFailure(
  error: Error & { digest?: string },
  boundary: 'route' | 'root',
) {
  clientLog.error('adminboard.page.render.failed', {
    boundary,
    digest: error.digest,
    path: currentPath(),
    ...errorAttributes(error),
  })
}
