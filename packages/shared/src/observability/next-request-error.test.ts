import { expect, it, vi } from 'vitest'
import { logNextRequestError } from './next-request-error.ts'

it('logs the route and the digest, without the query', () => {
  const logger = { error: vi.fn() }
  const error = Object.assign(new Error('boom'), { digest: '123' })
  logNextRequestError(
    logger,
    'console.request.failed',
    error,
    { path: '/reset-password?token=s3cret', method: 'GET' },
    { routePath: '/(auth)/reset-password', routeType: 'render' },
  )
  expect(logger.error).toHaveBeenCalledWith('console.request.failed', {
    method: 'GET',
    path: '/reset-password',
    route: '/(auth)/reset-password',
    routeType: 'render',
    digest: '123',
    error,
  })
})
