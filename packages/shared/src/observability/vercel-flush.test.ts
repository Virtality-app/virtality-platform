import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createAppLogger } from './index.ts'

const REQUEST_CONTEXT = Symbol.for('@vercel/request-context')

describe('logging inside a Vercel function', () => {
  afterEach(() => {
    delete (globalThis as Record<symbol, unknown>)[REQUEST_CONTEXT]
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })

  it('keeps the function alive until the record is sent', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    let received = 0
    const collector = createServer((request, response) => {
      received += 1
      request.resume()
      response.end('{}')
    })
    await new Promise<void>((resolve) => collector.listen(0, resolve))
    const { port } = collector.address() as AddressInfo
    vi.stubEnv('OTEL_LOGS_ENABLED', 'true')
    vi.stubEnv(
      'OTEL_EXPORTER_OTLP_LOGS_ENDPOINT',
      `http://127.0.0.1:${port}/v1/logs`,
    )

    const pending: Promise<unknown>[] = []
    Object.assign(globalThis, {
      [REQUEST_CONTEXT]: {
        get: () => ({
          waitUntil: (promise: Promise<unknown>) => pending.push(promise),
        }),
      },
    })

    createAppLogger({ serviceName: 'vercel-test' }).info('test.event')
    expect(pending).toHaveLength(1)
    await Promise.all(pending)
    // Well before the five-second batch timer.
    expect(received).toBe(1)

    collector.closeAllConnections()
    await new Promise((resolve) => collector.close(resolve))
  })
})
