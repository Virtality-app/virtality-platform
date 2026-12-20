import { errorAttributes, type ClientLogAttributes } from './client-log.js'

type ErrorTarget = Pick<Window, 'addEventListener' | 'removeEventListener'>

type WatchOptions = {
  target?: ErrorTarget
  /** At most this many reports per page load, so a loop can't flood the API. */
  limit?: number
  /** The page the error happened on. */
  path?: () => string
}

// Browser noise that says nothing about our code.
const IGNORED_MESSAGES = [
  // Benign: a resize callback ran past one frame.
  /^ResizeObserver loop/,
  // A cross-origin script failed and the browser hid the details.
  /^Script error\.?$/,
]
const IGNORED_SOURCES = /^(chrome|moz|safari)(-web)?-extension:/

/**
 * Reports uncaught errors and unhandled promise rejections, each distinct
 * message once. Returns a function that stops watching.
 */
export function watchUncaughtErrors(
  report: (attributes: ClientLogAttributes) => void,
  {
    target = window,
    limit = 20,
    path = () => window.location.pathname,
  }: WatchOptions = {},
): () => void {
  const seen = new Set<string>()

  const send = (
    kind: 'error' | 'unhandledrejection',
    error: unknown,
    extra: ClientLogAttributes = {},
  ) => {
    const attributes: ClientLogAttributes = {
      kind,
      path: path(),
      ...errorAttributes(error),
      ...extra,
    }
    const message = String(attributes.errorMessage ?? '')
    if (IGNORED_MESSAGES.some((pattern) => pattern.test(message))) return

    const key = `${kind}:${attributes.errorName}:${message}`
    if (seen.has(key) || seen.size >= limit) return
    seen.add(key)
    report(attributes)
  }

  const onError = (event: Event) => {
    const { error, message, filename, lineno, colno } = event as ErrorEvent
    if (filename && IGNORED_SOURCES.test(filename)) return
    send('error', error ?? message, {
      source: filename || undefined,
      line: lineno || undefined,
      column: colno || undefined,
    })
  }
  const onRejection = (event: Event) =>
    send('unhandledrejection', (event as PromiseRejectionEvent).reason)

  target.addEventListener('error', onError)
  target.addEventListener('unhandledrejection', onRejection)
  return () => {
    target.removeEventListener('error', onError)
    target.removeEventListener('unhandledrejection', onRejection)
  }
}
