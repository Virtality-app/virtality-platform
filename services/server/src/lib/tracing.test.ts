import { createServer, get, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { Hono } from 'hono'
import {
  InMemorySpanExporter,
  SimpleSpanProcessor,
} from '@opentelemetry/sdk-trace-node'
import { createAppLogger, withSpan } from '@virtality/shared/observability'
import type { AppContext } from '../index.ts'
import { createRequestLog } from '../middleware/request-log.ts'
import { startTracing } from './tracing.ts'

const callNodeHttp = (url: string) =>
  new Promise<void>((resolve, reject) => {
    get(url, (response) => {
      response.resume()
      response.on('end', resolve)
    }).on('error', reject)
  })

describe('startTracing', () => {
  const exporter = new InMemorySpanExporter()
  let stop: () => Promise<void>
  let upstream: Server
  let upstreamUrl: string

  beforeAll(async () => {
    vi.stubEnv('OTEL_LOGS_ENABLED', 'false')
    vi.spyOn(console, 'log').mockImplementation(() => {})
    stop = startTracing(new SimpleSpanProcessor(exporter))
    upstream = createServer((request, response) => {
      response.statusCode = request.url?.startsWith('/broken') ? 503 : 200
      response.end('ok')
    })
    await new Promise<void>((resolve) => upstream.listen(0, resolve))
    upstreamUrl = `http://localhost:${(upstream.address() as AddressInfo).port}`
  })
  beforeEach(() => exporter.reset())
  afterAll(async () => {
    await stop()
    upstream.close()
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })

  const request = async (work: () => Promise<unknown>) => {
    const app = new Hono<AppContext>()
    const logger = createAppLogger({ serviceName: 'tracing-test' })
    app.use(
      '*',
      createRequestLog({
        logger,
        metrics: { record: () => {} },
        plainText: false,
      }),
    )
    app.get('/items/:id', async (c) => {
      await work()
      return c.text('ok')
    })
    await app.request('/items/7?email=jane@example.com')
    const spans = exporter.getFinishedSpans()
    const root = spans.find((span) => span.name === 'GET /items/:id')
    return { root, steps: spans.filter((span) => span !== root) }
  }

  it.each([
    ['fetch', async (url: string) => void (await fetch(url)).body?.cancel()],
    ['node:http', callNodeHttp],
  ])('records a %s call as a step, without its query', async (_, call) => {
    const { root, steps } = await request(() =>
      call(`${upstreamUrl}/customers?email=jane@example.com`),
    )

    expect(root?.attributes).toMatchObject({
      'http.route': '/items/:id',
      'http.response.status_code': 200,
    })
    expect(steps).toHaveLength(1)
    expect(steps[0]?.parentSpanContext?.spanId).toBe(root?.spanContext().spanId)
    expect(steps[0]?.attributes['http.response.status_code']).toBe(200)
    const recorded = JSON.stringify(
      exporter
        .getFinishedSpans()
        .map(({ name, attributes }) => [name, attributes]),
    )
    expect(recorded).toContain('/customers')
    expect(recorded).not.toContain('jane')
  })

  it('marks a failed upstream call', async () => {
    const { steps } = await request(() => callNodeHttp(`${upstreamUrl}/broken`))

    expect(steps[0]?.status.code).toBe(2)
    expect(steps[0]?.attributes['http.response.status_code']).toBe(503)
  })

  it('records a failed step without its message', async () => {
    const { steps } = await request(() =>
      withSpan('email.send', {}, async () => {
        throw new TypeError('no mailbox jane@example.com')
      }).catch(() => {}),
    )

    expect(steps[0]).toMatchObject({
      name: 'email.send',
      status: { code: 2 },
      attributes: { 'error.type': 'TypeError' },
    })
    expect(JSON.stringify(steps[0]?.events)).not.toContain('jane')
  })

  it('ignores calls made outside a request', async () => {
    await callNodeHttp(upstreamUrl)
    await fetch(upstreamUrl)

    expect(exporter.getFinishedSpans()).toEqual([])
  })
})
