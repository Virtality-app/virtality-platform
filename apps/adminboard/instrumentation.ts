import type { Instrumentation } from 'next'

/** Next calls this for every error thrown while it handles a request. */
export const onRequestError: Instrumentation.onRequestError = async (
  error,
  request,
  context,
) => {
  // The logger needs Node, and Next also compiles this file for Edge.
  if (process.env.NEXT_RUNTIME !== 'nodejs') return

  const { logNextRequestError } =
    await import('@virtality/shared/observability')
  const { serverLogger } = await import('./lib/server-logger')
  logNextRequestError(
    serverLogger,
    'adminboard.request.failed',
    error,
    request,
    context,
  )
}
