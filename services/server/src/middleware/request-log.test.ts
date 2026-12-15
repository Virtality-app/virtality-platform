import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Hono } from 'hono'
import {
  createAppLogger,
  extendLogContext,
} from '@virtality/shared/observability'
import type { AppContext } from '../index.ts'
import { createRequestLog } from './request-log.ts'

describe('createRequestLog', () => {
  const lines: Record<string, unknown>[] = []
  const record = vi.fn()

  beforeEach(() => {
    vi.stubEnv('OTEL_LOGS_ENABLED', 'false')
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'log').mockImplementation((line: string) => {
      lines.push(JSON.parse(line))
    })
  })
  afterEach(() => {
    lines.length = 0
    record.mockReset()
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })

  const createApp = () => {
    const logger = createAppLogger({ serviceName: 'request-log-test' })
    const app = new Hono<AppContext>()
    app.use(
      '*',
      createRequestLog({ logger, metrics: { record }, plainText: false }),
    )
    app.get('/items/:id', async (c) => {
      extendLogContext({ userId: 'u1' })
      await Promise.resolve()
      logger.info('item.read')
      return c.text('ok')
    })
    app.get('/broken', () => {
      throw Object.assign(new Error('database is gone'), { code: 'P1001' })
    })
    return app
  }

  it('gives every line of a request the same id and user', async () => {
    const response = await createApp().request('/items/7', {
      headers: { 'x-request-id': 'caller-1' },
    })

    expect(response.headers.get('x-request-id')).toBe('caller-1')
    expect(lines).toMatchObject([
      { event: 'item.read', requestId: 'caller-1', userId: 'u1' },
      {
        event: 'http.request.completed',
        level: 'info',
        requestId: 'caller-1',
        userId: 'u1',
        route: '/items/:id',
        path: '/items/7',
        statusCode: 200,
      },
    ])
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ route: '/items/:id', statusCode: 200 }),
    )
  })

  it('keeps the token of a password reset link out of the log', async () => {
    await createApp().request(
      '/api/v1/auth/reset-password/s3cret?callbackURL=x',
    )

    expect(lines).toMatchObject([
      {
        route: '/api/v1/auth/reset-password/:token',
        path: '/api/v1/auth/reset-password/:token',
      },
    ])
    expect(JSON.stringify(lines)).not.toContain('s3cret')
  })

  it('logs what a route threw', async () => {
    const response = await createApp().request('/broken')

    expect(response.status).toBe(500)
    expect(lines).toMatchObject([
      {
        event: 'http.request.completed',
        level: 'error',
        statusCode: 500,
        errorMessage: 'database is gone',
        errorCode: 'P1001',
      },
    ])
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 500 }),
    )
  })

  it.each(['x'.repeat(101), 'a b', '{"a":1}'])(
    'replaces the unusable request id %s',
    async (received) => {
      const response = await createApp().request('/items/7', {
        headers: { 'x-request-id': received },
      })
      expect(response.headers.get('x-request-id')).toMatch(/^[\da-f-]{36}$/)
    },
  )
})
