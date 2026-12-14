import { getORPC } from '@virtality/react-query'

type ClientLogLevel = 'info' | 'warn' | 'error'

/** Ids, counts, codes and short messages. Never form text or patient data. */
export type ClientLogAttributes = Record<
  string,
  string | number | boolean | null | undefined
>

const send = (
  level: ClientLogLevel,
  event: string,
  attributes: ClientLogAttributes = {},
) => {
  // The server refuses strings over 2000 characters, and would drop the
  // whole record.
  const defined = Object.fromEntries(
    Object.entries(attributes)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => [
        key,
        typeof value === 'string' ? value.slice(0, 2000) : value,
      ]),
  ) as Record<string, string | number | boolean | null>

  if (level !== 'info') console[level](`[${event}]`, defined)

  try {
    getORPC()
      .clientLog.write.call({ level, event, attributes: defined })
      // Logging never breaks the UI.
      .catch(() => {})
  } catch {
    // The oRPC client isn't set up yet (before ORPCProvider renders).
  }
}

/**
 * The console's structured logs. The server writes each record under
 * `service.name=console`, so it shows up in Grafana as
 * `{service_name="console"}`. Name events `console.<subject>.<action>[.<outcome>]`
 * (docs/logging-spec.md).
 */
export const clientLog = {
  info: (event: string, attributes?: ClientLogAttributes) =>
    send('info', event, attributes),
  warn: (event: string, attributes?: ClientLogAttributes) =>
    send('warn', event, attributes),
  error: (event: string, attributes?: ClientLogAttributes) =>
    send('error', event, attributes),
}

/** The oRPC error code (`CONFLICT`, `NOT_FOUND`, ...), when there is one. */
export const errorCodeOf = (error: unknown): string | undefined =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  typeof error.code === 'string'
    ? error.code
    : undefined

/** The error fields docs/logging-spec.md asks every failure log to carry. */
export const errorAttributes = (error: unknown): ClientLogAttributes => ({
  errorCode: errorCodeOf(error),
  errorName: error instanceof Error ? error.name : undefined,
  errorMessage: error instanceof Error ? error.message : String(error),
  errorStack: error instanceof Error ? error.stack : undefined,
})
