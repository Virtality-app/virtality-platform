import type { Context } from 'hono'
import { createMiddleware } from 'hono/factory'
import {
  createRequestId,
  runWithLogContext,
  type AppLogger,
} from '@virtality/shared/observability'
import { API_PREFIX, ORPC_PREFIX } from '@virtality/shared/types'
import type { AppContext } from '../index.ts'
import type { createHttpMetrics } from '../lib/http-metrics.ts'

// oRPC procedures and Better Auth endpoints are mounted as one `/*` route
// each, but their paths are static (inputs travel in the body or query), so
// the raw path is already a bounded grouping key that names the procedure.
const STATIC_PATH_PREFIXES = [`${ORPC_PREFIX}/`, `${API_PREFIX}/auth/`]

// Callers choose this header, and it ends up on every log line of the request.
const VALID_REQUEST_ID = /^[\w.-]{1,100}$/

// The route pattern (`/api/v1/devices/:deviceId`) keeps path-parameter
// values out of the grouping key; the raw path stays alongside for drill-down.
function resolveRoute(c: Context) {
  if (STATIC_PATH_PREFIXES.some((prefix) => c.req.path.startsWith(prefix))) {
    return c.req.path
  }
  const patterns = c.req.matchedRoutes
    .map((r) => r.path)
    .filter((path) => path !== '*')
  return patterns.at(-1) ?? c.req.path
}

function resolveRequestId(c: Context) {
  const received = c.req.header('x-request-id')
  return received && VALID_REQUEST_ID.test(received)
    ? received
    : createRequestId()
}

type RequestLogDeps = {
  logger: Pick<AppLogger, 'info' | 'error'>
  metrics: ReturnType<typeof createHttpMetrics>
  /** One short console line per request instead of a log record. */
  plainText: boolean
}

/**
 * Logs each request, and gives everything logged while handling it the same
 * `requestId`. `authMiddleware` adds the `userId`.
 */
export function createRequestLog({
  logger,
  metrics,
  plainText,
}: RequestLogDeps) {
  return createMiddleware<AppContext>((c, next) => {
    const startedAt = Date.now()
    const requestId = resolveRequestId(c)

    c.set('requestId', requestId)
    c.header('x-request-id', requestId)

    return runWithLogContext({ requestId }, async () => {
      await next()

      const request = {
        method: c.req.method,
        route: resolveRoute(c),
        statusCode: c.res.status,
        durationMs: Date.now() - startedAt,
      }
      metrics.record(request)

      if (plainText) {
        console.log(`${c.req.method} ${c.req.path} ${c.res.status}`)
        return
      }

      // Neither a handled 5xx nor a thrown error reaches this middleware as
      // an exception: Hono turns a throw into a 500 and keeps it in `c.error`.
      const level = c.res.status >= 500 ? 'error' : 'info'
      logger[level]('http.request.completed', {
        ...request,
        path: c.req.path,
        userAgent: c.req.header('user-agent') ?? 'unknown',
        error: c.error,
      })
    })
  })
}
