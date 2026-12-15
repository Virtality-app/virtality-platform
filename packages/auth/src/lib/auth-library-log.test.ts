import { beforeEach, describe, expect, it, vi } from 'vitest'
import { APIError } from 'better-auth/api'

const mockLogger = () => ({
  debug: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
})
const authLogger = mockLogger()
const billingLogger = mockLogger()
vi.mock('./loggers.ts', () => ({ authLogger, billingLogger }))

const { logAuthLibrary } = await import('./auth-library-log.ts')

describe('logAuthLibrary', () => {
  beforeEach(() => vi.clearAllMocks())

  it('logs an unexpected error as an error', () => {
    const error = new Error('database is gone')
    logAuthLibrary('error', 'Failed to create user', error)
    expect(authLogger.error).toHaveBeenCalledWith(
      'auth.request.failed',
      { detail: 'Failed to create user', error },
      'Failed to create user',
    )
  })

  it('logs a Stripe failure as an error, despite its 4xx status', () => {
    const error = Object.assign(new Error('bad key'), { statusCode: 401 })
    logAuthLibrary('error', 'Failed to create Stripe customer', error)
    expect(authLogger.error).toHaveBeenCalledOnce()
  })

  it('finds an error passed as the message', () => {
    const error = new Error('boom')
    logAuthLibrary('error', error)
    expect(authLogger.error).toHaveBeenCalledWith(
      'auth.request.failed',
      { detail: undefined, error },
      undefined,
    )
  })

  it('logs wrong credentials as info, without the email address', () => {
    logAuthLibrary('error', 'User not found', { email: 'a@example.test' })
    expect(authLogger.info).toHaveBeenCalledOnce()
    expect(JSON.stringify(authLogger.info.mock.calls)).not.toContain('example')
  })

  it('logs a refused request as a warning', () => {
    logAuthLibrary('error', 'x', new APIError('BAD_REQUEST', { message: 'no' }))
    expect(authLogger.error).not.toHaveBeenCalled()
    expect(authLogger.warn).toHaveBeenCalledOnce()
  })

  it('logs a lost Stripe webhook as a billing error', () => {
    logAuthLibrary('error', 'Stripe webhook failed. Error: no such plan')
    expect(billingLogger.error).toHaveBeenCalledWith(
      'billing.stripe_webhook.failed',
      expect.anything(),
      'Stripe webhook failed. Error: no such plan',
    )
  })
})
