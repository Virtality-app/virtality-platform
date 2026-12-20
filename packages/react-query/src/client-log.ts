import { getORPC } from './orpc.js'

export type ClientLogLevel = 'info' | 'warn' | 'error'

/** Ids, counts, codes and short messages. Never form text or patient data. */
export type ClientLogAttributes = Record<
  string,
  string | number | boolean | null | undefined
>

export type ClientLog = Record<
  ClientLogLevel,
  (event: string, attributes?: ClientLogAttributes) => void
>

/**
 * The procedure that writes an app's records: `write` for the console
 * (`console.*` events), `writeAdminboard` for Adminboard (`adminboard.*`,
 * admins only).
 */
export type ClientLogProcedure = 'write' | 'writeAdminboard'

// The server refuses strings over 2000 characters, and would drop the whole
// record.
const MAX_STRING = 2000

/**
 * A browser app's structured logs. The server writes each record under the
 * app's `service.name`, so it shows up in Grafana as
 * `{service_name="console"}` or `{service_name="adminboard"}`. Name events
 * `<app>.<subject>.<action>[.<outcome>]` (docs/logging-spec.md). Logging
 * never throws and never blocks the UI.
 */
export function createClientLog(procedure: ClientLogProcedure): ClientLog {
  const send = (
    level: ClientLogLevel,
    event: string,
    attributes: ClientLogAttributes = {},
  ) => {
    const defined = Object.fromEntries(
      Object.entries(attributes)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => [
          key,
          typeof value === 'string' ? value.slice(0, MAX_STRING) : value,
        ]),
    ) as Record<string, string | number | boolean | null>

    if (level !== 'info') console[level](`[${event}]`, defined)

    try {
      getORPC()
        .clientLog[procedure].call({ level, event, attributes: defined })
        // Logging never breaks the UI.
        .catch(() => {})
    } catch {
      // The oRPC client isn't set up yet (before ORPCProvider renders).
    }
  }

  return {
    info: (event, attributes) => send('info', event, attributes),
    warn: (event, attributes) => send('warn', event, attributes),
    error: (event, attributes) => send('error', event, attributes),
  }
}

/** The oRPC error code (`CONFLICT`, `NOT_FOUND`, ...), when there is one. */
export const errorCodeOf = (error: unknown): string | undefined =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  typeof error.code === 'string'
    ? error.code
    : undefined

/** The HTTP status of an oRPC error (404, 409, 500, ...), when there is one. */
export const errorStatusOf = (error: unknown): number | undefined =>
  typeof error === 'object' &&
  error !== null &&
  'status' in error &&
  typeof error.status === 'number'
    ? error.status
    : undefined

/** The error fields docs/logging-spec.md asks every failure log to carry. */
export const errorAttributes = (error: unknown): ClientLogAttributes => ({
  errorCode: errorCodeOf(error),
  errorStatus: errorStatusOf(error),
  errorName: error instanceof Error ? error.name : undefined,
  errorMessage: error instanceof Error ? error.message : String(error),
  errorStack: error instanceof Error ? error.stack : undefined,
})
