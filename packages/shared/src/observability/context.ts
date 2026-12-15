import { AsyncLocalStorage } from 'node:async_hooks'

export type LogContext = Record<string, unknown>

declare global {
  var __virtalityLogContext__: AsyncLocalStorage<LogContext> | undefined
}

// On globalThis because a bundler can load this module twice, and both copies
// must see the same request.
function getStorage() {
  globalThis.__virtalityLogContext__ ??= new AsyncLocalStorage()
  return globalThis.__virtalityLogContext__
}

/**
 * Runs `callback` with `context` attached: every log line written inside it,
 * by any logger and after any `await`, carries these attributes.
 */
export function runWithLogContext<Result>(
  context: LogContext,
  callback: () => Result,
): Result {
  return getStorage().run({ ...getLogContext(), ...context }, callback)
}

/**
 * Adds attributes to the current context, such as the user once the session
 * is known. Does nothing outside `runWithLogContext`.
 */
export function extendLogContext(context: LogContext) {
  Object.assign(getStorage().getStore() ?? {}, context)
}

export function getLogContext(): LogContext {
  return getStorage().getStore() ?? {}
}
