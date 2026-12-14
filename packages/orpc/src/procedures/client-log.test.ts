import { call } from '@orpc/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const logger = vi.hoisted(() => ({
  debug: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
  child: vi.fn(),
}))

vi.mock('@virtality/shared/observability', () => ({
  createAppLogger: () => logger,
}))

const { clientLog } = await import('./client-log.ts')

function contextFor(userId: string) {
  return {
    prisma: {},
    user: { id: userId, role: 'user' },
    session: { id: 's1' },
    headers: new Headers(),
  } as never
}

beforeEach(() => vi.clearAllMocks())

describe('clientLog.write', () => {
  it('logs the record at its level under the caller', async () => {
    await call(
      clientLog.write,
      {
        level: 'error',
        event: 'console.session_completion.finish.failed',
        attributes: { patientSessionId: 'session-1', errorCode: 'TIMEOUT' },
      },
      { context: contextFor('user-1') },
    )

    expect(logger.error).toHaveBeenCalledWith(
      'console.session_completion.finish.failed',
      { patientSessionId: 'session-1', errorCode: 'TIMEOUT', userId: 'user-1' },
    )
  })

  it('does not let a record claim another user', async () => {
    await call(
      clientLog.write,
      {
        level: 'warn',
        event: 'console.session_end.no_session',
        attributes: { userId: 'someone-else' },
      },
      { context: contextFor('user-1') },
    )

    expect(logger.warn).toHaveBeenCalledWith('console.session_end.no_session', {
      userId: 'user-1',
    })
  })

  it.each([
    ['another service', 'server.anything.failed'],
    ['too few parts', 'console.failed'],
    ['capitals', 'console.Session.failed'],
  ])('refuses an event name with %s', async (_, event) => {
    await expect(
      call(
        clientLog.write,
        { level: 'info', event, attributes: {} },
        { context: contextFor('user-1') },
      ),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' })
    expect(logger.info).not.toHaveBeenCalled()
  })

  it('refuses nested attribute values', async () => {
    await expect(
      call(
        clientLog.write,
        {
          level: 'info',
          event: 'console.session_end.received',
          attributes: { nested: { a: 1 } } as never,
        },
        { context: contextFor('user-1') },
      ),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' })
  })
})
