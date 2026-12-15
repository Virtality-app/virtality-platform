import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createAppLogger,
  extendLogContext,
  runWithLogContext,
  type LogAttributes,
} from './index.ts'

describe('createAppLogger', () => {
  const lines: Record<string, unknown>[] = []
  let serviceCount = 0

  beforeEach(() => {
    vi.stubEnv('OTEL_LOGS_ENABLED', 'false')
    vi.spyOn(console, 'log').mockImplementation((line: string) => {
      lines.push(JSON.parse(line))
    })
  })
  afterEach(() => {
    lines.length = 0
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })

  // Runtimes are cached per service name, so each logger gets its own.
  const createLogger = (defaultAttributes?: LogAttributes) =>
    createAppLogger({
      serviceName: `logger-test-${serviceCount++}`,
      defaultAttributes,
    })

  it('replaces `error` with separate error fields', () => {
    createLogger().error('test.failed', { error: new TypeError('boom') })
    expect(lines[0]).toMatchObject({
      errorName: 'TypeError',
      errorMessage: 'boom',
      errorStack: expect.stringContaining('boom'),
    })
    expect(lines[0]).not.toHaveProperty('error')
  })

  it('adds the context to every line, after awaits and from child loggers', async () => {
    const logger = createLogger()
    const handle = (requestId: string, userId: string) =>
      runWithLogContext({ requestId }, async () => {
        await new Promise((resolve) => setTimeout(resolve, 1))
        extendLogContext({ userId })
        await new Promise((resolve) => setTimeout(resolve, 1))
        logger.child({ component: 'deep' }).info('test.event')
      })

    await Promise.all([handle('r1', 'u1'), handle('r2', 'u2')])
    logger.info('test.outside')

    expect(lines).toMatchObject([
      { requestId: 'r1', userId: 'u1', component: 'deep' },
      { requestId: 'r2', userId: 'u2', component: 'deep' },
      { event: 'test.outside' },
    ])
    expect(lines[2]).not.toHaveProperty('requestId')
  })

  it('lets a call override the context, but not with undefined', () => {
    const logger = createLogger()
    runWithLogContext({ requestId: 'r1', userId: 'u1' }, () =>
      logger.info('test.event', { requestId: undefined, userId: 'u2' }),
    )
    expect(lines[0]).toMatchObject({ requestId: 'r1', userId: 'u2' })
  })

  it('cuts long text and long lists', () => {
    createLogger().info('test.event', {
      text: 'x'.repeat(20_000),
      list: Array.from({ length: 5_000 }, (_, i) => i),
    })
    expect(lines[0]?.text).toMatch(/… \[20000 characters\]$/)
    expect((lines[0]?.list as string).length).toBeLessThan(8_100)
  })

  it('never throws', () => {
    const report = vi.spyOn(console, 'error').mockImplementation(() => {})
    const broken = {
      get value() {
        throw new Error('getter')
      },
    }
    expect(() => createLogger().info('test.event', { broken })).not.toThrow()
    expect(report).toHaveBeenCalledOnce()
  })

  it.each([['SERVICE_VERSION'], ['VERCEL_GIT_COMMIT_SHA'], ['KOYEB_GIT_SHA']])(
    'reports the commit in %s as the version',
    (name) => {
      vi.stubEnv('SERVICE_VERSION', '')
      vi.stubEnv(name, 'abc123')
      createLogger().info('test.event')
      expect(lines[0]?.['service.version']).toBe('abc123')
    },
  )
})
