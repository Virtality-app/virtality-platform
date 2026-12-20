import { call } from '@orpc/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const logger = vi.hoisted(() => ({
  debug: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
  child: vi.fn(),
}))

const loggers = vi.hoisted(() => new Map<string, typeof logger>())

vi.mock('@virtality/shared/observability', () => ({
  createAppLogger: ({ serviceName }: { serviceName: string }) => {
    const created = {
      debug: vi.fn(),
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
      child: vi.fn(),
    }
    // The console's records use `logger`, so the tests below read it.
    loggers.set(serviceName, serviceName === 'console' ? logger : created)
    return loggers.get(serviceName)
  },
}))

const { clientLog } = await import('./client-log.ts')

function contextFor(userId: string, role = 'user') {
  return {
    prisma: {},
    user: { id: userId, role },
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

describe('clientLog.writeAdminboard', () => {
  it('logs the record under the adminboard service', async () => {
    await call(
      clientLog.writeAdminboard,
      {
        level: 'error',
        event: 'adminboard.action.failed',
        attributes: { message: 'Failed to delete audience' },
      },
      { context: contextFor('admin-1', 'admin') },
    )

    expect(loggers.get('adminboard')!.error).toHaveBeenCalledWith(
      'adminboard.action.failed',
      { message: 'Failed to delete audience', userId: 'admin-1' },
    )
    expect(logger.error).not.toHaveBeenCalled()
  })

  it('refuses a non-admin', async () => {
    await expect(
      call(
        clientLog.writeAdminboard,
        { level: 'error', event: 'adminboard.action.failed', attributes: {} },
        { context: contextFor('user-1') },
      ),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' })
  })

  it('refuses a console event name', async () => {
    await expect(
      call(
        clientLog.writeAdminboard,
        {
          level: 'info',
          event: 'console.session_end.received',
          attributes: {},
        },
        { context: contextFor('admin-1', 'admin') },
      ),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' })
  })
})
