const MAX_CAUSE_DEPTH = 3

export type ErrorAttributes = {
  errorName?: string
  errorMessage: string
  errorCode?: number | string
  errorStack?: string
  errorCause?: string
}

type ErrorLike = {
  name?: unknown
  message: string
  stack?: unknown
  code?: unknown
  cause?: unknown
}

function isErrorLike(value: unknown): value is ErrorLike {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string'
  )
}

function toText(value: unknown): string {
  if (typeof value === 'string') return value
  try {
    return JSON.stringify(value) ?? String(value)
  } catch {
    return String(value)
  }
}

function asText(value: unknown) {
  return typeof value === 'string' && value !== '' ? value : undefined
}

function asCode(value: unknown) {
  return typeof value === 'number' ? value : asText(value)
}

/** Stripe's errors and many of ours say `Error`; the class says which one. */
function readName(error: ErrorLike) {
  const name = asText(error.name)
  if (name && name !== 'Error') return name
  return asText(error.constructor?.name) ?? name
}

/** The errors behind `error`, nearest first. */
function listCauses(error: ErrorLike): unknown[] {
  const causes: unknown[] = []
  let current: unknown = error
  while (causes.length < MAX_CAUSE_DEPTH && isErrorLike(current)) {
    // Node wraps a failed connection to several addresses in an
    // AggregateError with an empty message; the reason is in `errors`.
    const next: unknown =
      current.cause ??
      (current instanceof AggregateError ? current.errors[0] : undefined)
    if (next === undefined || next === null) break
    causes.push(next)
    current = next
  }
  return causes
}

/**
 * One flat field per fact, so Loki can filter and group on each of them.
 * Accepts anything that can be thrown.
 */
export function describeError(error: unknown): ErrorAttributes {
  if (!isErrorLike(error)) return { errorMessage: toText(error) }

  const causes = listCauses(error)
  return {
    errorName: readName(error),
    errorMessage: error.message,
    // `fetch failed` has no code itself; the cause says ECONNREFUSED.
    errorCode: [error, ...causes]
      .map((item) => (isErrorLike(item) ? asCode(item.code) : undefined))
      .find((code) => code !== undefined),
    errorStack: asText(error.stack),
    errorCause:
      causes
        .map((cause) =>
          isErrorLike(cause)
            ? `${readName(cause) ?? 'Error'}: ${cause.message}`
            : toText(cause),
        )
        .join(' < ') || undefined,
  }
}
