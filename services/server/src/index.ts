import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serve } from '@hono/node-server'
import { auth, onProvisionedDevicesOwned } from '@virtality/auth'
import type { AuthContext } from '@virtality/auth'
import {
  createAppLogger,
  createAppMeter,
  exitOnCrash,
  shutdownObservability,
} from '@virtality/shared/observability'

import { authMiddleware } from './middleware/auth.ts'
import { orpcMiddleware } from './middleware/orpc.ts'
import { createRequestLog } from './middleware/request-log.ts'
import { findDeviceByDeviceId } from './data/device.ts'
import { ORPC_PREFIX, isPrPreviewOrigin } from '@virtality/shared/types'
import { devicePairingRoutes } from './routes/device-pairing.ts'
import { scheduleStripeSubscriptionReconciliation } from './lib/schedule-stripe-subscription-reconciliation.ts'
import { scheduleImmersiveVideoCleanup } from './lib/schedule-immersive-video-cleanup.ts'
import { createHttpMetrics } from './lib/http-metrics.ts'
import { startTracing } from './lib/tracing.ts'
import { analytics } from './lib/analytics.ts'

const ENV =
  process.env.ENV === 'production'
    ? 'production'
    : process.env.ENV === 'preview'
      ? 'preview'
      : 'development'

const TOKEN_ID = process.env.CLOUDFLARE_TURN_TOKEN_ID
const API_TOKEN = process.env.CLOUDFLARE_TURN_API_TOKEN
const ttl = Number(process.env.CLOUDFLARE_TURN_TTL_SECONDS ?? 86400)

if (!TOKEN_ID || !API_TOKEN) {
  throw new Error(
    'CLOUDFLARE_TURN_TOKEN_ID and CLOUDFLARE_TURN_API_TOKEN must be set',
  )
}

// `headset_paired` belongs to the Device's owner. A Provisioned Device has
// none when staff pair it, so it reports here, once redemption gives it one.
onProvisionedDevicesOwned(({ userId, deviceRecordIds }) => {
  for (const deviceRecordId of deviceRecordIds) {
    analytics.capture({
      distinctId: userId,
      event: 'headset_paired',
      properties: { device_record_id: deviceRecordId },
      setOnce: { first_headset_paired_at: new Date().toISOString() },
    })
  }
})

const app = new Hono<AppContext>()
const logger = createAppLogger({
  serviceName: 'server',
  defaultAttributes: {
    runtime: 'hono',
  },
})
const httpLogger = logger.child({
  component: 'http',
})
const stopTracing = startTracing()
const sendTelemetry = async () => {
  await Promise.all([shutdownObservability(), stopTracing()])
}
exitOnCrash(logger, sendTelemetry)
const httpMetrics = createHttpMetrics(createAppMeter({ serviceName: 'server' }))

// Docker's HEALTHCHECK polls this, and the deploy job waits on it. It sits
// ahead of the request logger so the polls stay out of the logs and HTTP
// metrics.
app.get('/healthz', (c) => c.text('ok'))

app.use(
  '*',
  createRequestLog({
    logger: httpLogger,
    metrics: httpMetrics,
    plainText: ENV === 'development',
  }),
)

const CORS_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:3002',
  'https://virtality.app',
  'https://www.virtality.app',
  'https://preview-web.virtality.app',
  'https://admin.virtality.app',
  'https://preview-admin.virtality.app',
  'https://console.virtality.app',
  'https://preview-console.virtality.app',
]

app.use(
  cors({
    // PR previews only ever call staging, so production keeps the fixed list.
    origin: (origin) =>
      CORS_ORIGINS.includes(origin) ||
      (ENV !== 'production' && isPrPreviewOrigin(origin))
        ? origin
        : null,
    allowHeaders: ['Content-Type', 'Authorization'],
    allowMethods: ['POST', 'GET', 'PUT', 'OPTIONS'],
    exposeHeaders: ['Content-Length'],
    maxAge: 600,
    credentials: true,
  }),
)

app.use('/api/v1/auth/*', authMiddleware)

app.on(['GET', 'POST'], '/api/v1/auth/*', (c) => auth.handler(c.req.raw))

// Legacy route for VR deviceId check
app.use('/api/v1/devices/:deviceId', async (c) => {
  const { deviceId } = c.req.param()

  const device = await findDeviceByDeviceId(deviceId)

  if (!device) {
    return c.json(null)
  }

  return c.json({ device })
})

app.route('/api/v1/device-pairing', devicePairingRoutes)

app.use(`${ORPC_PREFIX}/*`, authMiddleware, orpcMiddleware)

app.use('/api/casting/ice-servers', authMiddleware, async (c) => {
  try {
    const response = await fetch(
      `https://rtc.live.cloudflare.com/v1/turn/keys/${TOKEN_ID}/credentials/generate-ice-servers`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${API_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ttl }),
        cache: 'no-store',
      },
    )

    if (!response.ok) {
      logger.error('casting.ice_servers.failed', {
        upstreamStatus: response.status,
      })
      return c.json(
        { error: 'Failed to generate casting ICE servers' },
        { status: 502 },
      )
    }

    const data = (await response.json()) as {
      iceServers?: RTCIceServer[]
    }

    if (!Array.isArray(data.iceServers) || data.iceServers.length === 0) {
      logger.error('casting.ice_servers.failed', { reason: 'empty_list' })
      return c.json(
        { error: 'Cloudflare returned no ICE servers' },
        { status: 502 },
      )
    }

    return c.json(
      { iceServers: data.iceServers },
      {
        headers: {
          'Cache-Control': 'no-store',
        },
      },
    )
  } catch (error) {
    logger.error('casting.ice_servers.failed', { error })
    return c.json(
      { error: 'Failed to generate casting ICE servers' },
      { status: 502 },
    )
  }
})

let server: ReturnType<typeof serve> | undefined

if (ENV === 'development' || process.env.LISTEN === 'true') {
  logger.info('service.start', {
    host: '0.0.0.0',
    port: 8080,
    mode: 'node-server',
    env: ENV,
  })
  server = serve({ fetch: app.fetch, port: 8080, hostname: '0.0.0.0' })
  scheduleStripeSubscriptionReconciliation(logger)
  scheduleImmersiveVideoCleanup(logger)
}

export default app

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    // Production logs ~60 shutdowns per start; until that is understood the
    // line is debug-level so it does not drown the info stream.
    logger.debug('service.shutdown', { signal, service: 'server' })
    const closeServer = () =>
      new Promise<void>((resolve) => {
        if (!server) return resolve()
        server.close(() => resolve())
      })
    void closeServer()
      .finally(() => analytics.shutdown())
      .finally(() => sendTelemetry())
      .finally(() => process.exit(0))
  })
}

export type AppContext = {
  Variables: AuthContext & {
    requestId: string
  }
}
