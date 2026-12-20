import { afterEach, describe, expect, it, vi } from 'vitest'

const clientLog = vi.hoisted(() => ({
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
}))
vi.mock('@/lib/client-log', () => ({ clientLog }))

const { failureToastLevel, logFailureToast, logRenderFailure } =
  await import('./browser-logs')

const apiError = (status: number, code: string) =>
  Object.assign(new Error(code), { status, code })

afterEach(() => vi.clearAllMocks())

describe('failureToastLevel', () => {
  it.each([
    ['a server error', apiError(500, 'INTERNAL_SERVER_ERROR'), 'error'],
    ['a failed request', new TypeError('Failed to fetch'), 'error'],
    ['a refused request', apiError(409, 'CONFLICT'), 'warn'],
    ['a check in the browser', undefined, 'warn'],
    ['a signed-out call', apiError(401, 'UNAUTHORIZED'), 'info'],
  ])('rates %s as %s', (_, error, level) => {
    expect(failureToastLevel(error)).toBe(level)
  })
})

describe('logFailureToast', () => {
  it('logs a failure with the toast title, page and error', () => {
    logFailureToast(
      'Failed to delete audience',
      apiError(500, 'INTERNAL_SERVER_ERROR'),
    )

    expect(clientLog.error).toHaveBeenCalledWith(
      'adminboard.action.failed',
      expect.objectContaining({
        toastTitle: 'Failed to delete audience',
        path: '/',
        errorCode: 'INTERNAL_SERVER_ERROR',
        errorStatus: 500,
      }),
    )
  })

  it('logs a refused request as rejected', () => {
    logFailureToast('Failed to save coupon', apiError(409, 'CONFLICT'))

    expect(clientLog.warn).toHaveBeenCalledWith(
      'adminboard.action.rejected',
      expect.objectContaining({ errorCode: 'CONFLICT' }),
    )
  })

  it('logs a toast without an error, with no error fields', () => {
    logFailureToast('That cell is already occupied.')

    expect(clientLog.warn).toHaveBeenCalledWith('adminboard.action.rejected', {
      toastTitle: 'That cell is already occupied.',
      path: '/',
    })
  })
})

describe('logRenderFailure', () => {
  it('logs the boundary and digest', () => {
    const error = Object.assign(new Error('render broke'), { digest: 'd1' })

    logRenderFailure(error, 'root')

    expect(clientLog.error).toHaveBeenCalledWith(
      'adminboard.page.render.failed',
      expect.objectContaining({
        boundary: 'root',
        digest: 'd1',
        errorMessage: 'render broke',
      }),
    )
  })
})
