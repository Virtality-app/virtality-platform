import { ORPCError } from '@orpc/server'

/**
 * A plain `new Error('…')` is how our own code refuses something ("That
 * Promotion Code is invalid"). Prisma, Stripe and the runtime throw
 * subclasses or set another name.
 */
export function isRejection(error: unknown): error is Error {
  return (
    error instanceof Error &&
    error.name === 'Error' &&
    Object.getPrototypeOf(error) === Error.prototype
  )
}

/**
 * The API error for something a procedure didn't map itself. Anything but a
 * rejection is a 500, so it is logged as an error with its stack and counts in
 * the error rate. The caller reads the same message either way.
 */
export function toUnexpectedError(
  prefix: string,
  error: unknown,
): ORPCError<string, unknown> {
  if (error instanceof ORPCError) return error
  return new ORPCError(
    isRejection(error) ? 'BAD_REQUEST' : 'INTERNAL_SERVER_ERROR',
    {
      message: error instanceof Error ? `${prefix}: ${error.message}` : prefix,
      cause: error,
    },
  )
}
