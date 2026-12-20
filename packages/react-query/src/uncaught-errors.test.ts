import { describe, expect, it, vi } from 'vitest'
import { watchUncaughtErrors } from './uncaught-errors.ts'

const setup = (limit?: number) => {
  const target = new EventTarget()
  const report = vi.fn()
  const stop = watchUncaughtErrors(report, {
    target: target as unknown as Window,
    limit,
    path: () => '/customers/c1',
  })
  return { target, report, stop }
}

const errorEvent = (error: unknown, init: ErrorEventInit = {}) =>
  new ErrorEvent('error', {
    error,
    message: error instanceof Error ? error.message : String(error),
    ...init,
  })

const rejection = (reason: unknown) =>
  Object.assign(new Event('unhandledrejection'), { reason })

describe('watchUncaughtErrors', () => {
  it('reports an uncaught error with the page and source', () => {
    const { target, report } = setup()

    target.dispatchEvent(
      errorEvent(new TypeError('x is undefined'), {
        filename: 'https://admin.virtality.app/_next/static/chunks/app.js',
        lineno: 12,
        colno: 4,
      }),
    )

    expect(report).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'error',
        path: '/customers/c1',
        errorName: 'TypeError',
        errorMessage: 'x is undefined',
        line: 12,
        column: 4,
      }),
    )
  })

  it('reports an unhandled rejection', () => {
    const { target, report } = setup()

    target.dispatchEvent(rejection(new Error('upload failed')))

    expect(report).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'unhandledrejection',
        errorMessage: 'upload failed',
      }),
    )
  })

  it('reports each distinct message once, up to the limit', () => {
    const { target, report } = setup(2)

    target.dispatchEvent(rejection(new Error('a')))
    target.dispatchEvent(rejection(new Error('a')))
    target.dispatchEvent(rejection(new Error('b')))
    target.dispatchEvent(rejection(new Error('c')))

    expect(report).toHaveBeenCalledTimes(2)
  })

  it('ignores browser noise and extensions', () => {
    const { target, report } = setup()

    target.dispatchEvent(
      errorEvent(
        'ResizeObserver loop completed with undelivered notifications.',
      ),
    )
    target.dispatchEvent(errorEvent('Script error.'))
    target.dispatchEvent(
      errorEvent(new Error('boom'), {
        filename: 'chrome-extension://abc/content.js',
      }),
    )

    expect(report).not.toHaveBeenCalled()
  })

  it('stops watching', () => {
    const { target, report, stop } = setup()
    stop()

    target.dispatchEvent(rejection(new Error('late')))

    expect(report).not.toHaveBeenCalled()
  })
})
