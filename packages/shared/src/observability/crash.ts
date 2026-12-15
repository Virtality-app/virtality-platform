import type { AppLogger } from './index.js'

const FLUSH_TIMEOUT_MS = 3_000

/**
 * Logs an error nothing caught, sends it, and exits with code 1 so the host
 * restarts the process. Node already exits on both events; without this the
 * reason only reaches the container's own output.
 */
export function exitOnCrash(
  logger: Pick<AppLogger, 'error'>,
  flush: () => Promise<void>,
) {
  let crashed = false
  for (const origin of ['uncaughtException', 'unhandledRejection'] as const) {
    process.on(origin, (error: unknown) => {
      logger.error('service.crashed', { origin, error })
      // A second crash while the first is being sent must not cut it short.
      if (crashed) return
      crashed = true

      const timeout = new Promise((resolve) =>
        setTimeout(resolve, FLUSH_TIMEOUT_MS),
      )
      void Promise.race([flush().catch(() => {}), timeout]).finally(() =>
        process.exit(1),
      )
    })
  }
}
