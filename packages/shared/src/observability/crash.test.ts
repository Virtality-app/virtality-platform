import { afterEach, describe, expect, it, vi } from 'vitest'
import { exitOnCrash } from './crash.ts'

describe('exitOnCrash', () => {
  const listeners = new Map<string, (error: unknown) => void>()
  const exit = vi.fn()

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
    exit.mockReset()
  })

  const install = (flush: () => Promise<void>) => {
    vi.spyOn(process, 'exit').mockImplementation(exit as never)
    vi.spyOn(process, 'on').mockImplementation(((
      event: string,
      listener: (error: unknown) => void,
    ) => {
      listeners.set(event, listener)
      return process
    }) as never)
    const logger = { error: vi.fn() }
    exitOnCrash(logger, flush)
    return logger
  }

  it('logs the crash and sends it before exiting with code 1', async () => {
    let sent = () => {}
    const logger = install(() => new Promise((resolve) => (sent = resolve)))
    const error = new Error('boom')

    listeners.get('unhandledRejection')!(error)
    expect(logger.error).toHaveBeenCalledWith('service.crashed', {
      origin: 'unhandledRejection',
      error,
    })
    await Promise.resolve()
    expect(exit).not.toHaveBeenCalled()

    sent()
    await vi.waitFor(() => expect(exit).toHaveBeenCalledWith(1))
  })

  it('exits anyway when the logs cannot be sent', async () => {
    vi.useFakeTimers()
    install(() => new Promise(() => {}))
    listeners.get('uncaughtException')!(new Error('boom'))
    await vi.advanceTimersByTimeAsync(3_000)
    expect(exit).toHaveBeenCalledWith(1)
  })
})
