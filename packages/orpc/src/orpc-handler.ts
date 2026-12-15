import { RPCHandler } from '@orpc/server/fetch'
import { onError, ORPCError, ValidationError } from '@orpc/server'
import {
  createAppLogger,
  describeFields,
} from '@virtality/shared/observability'
import { router } from './router.ts'

const orpcLogger = createAppLogger({
  serviceName: 'server',
  defaultAttributes: {
    component: 'orpc',
  },
})

/** `path` + `message` per issue; enough to name the offending field. */
function toIssueSummaries(error: ORPCError<string, unknown>) {
  if (!(error.cause instanceof ValidationError)) return undefined
  return error.cause.issues.map((issue) => ({
    path: issue.path
      ?.map((segment) =>
        typeof segment === 'object' ? String(segment.key) : String(segment),
      )
      .join('.'),
    message: issue.message,
  }))
}

/** A signed-out caller is expected; it must not hide the failures that aren't. */
function resolveLevel(error: ORPCError<string, unknown>) {
  if (error.status >= 500) return 'error'
  return error.status === 401 ? 'info' : 'warn'
}

export const orpcHandler = new RPCHandler(router, {
  plugins: [],
  // Procedure-level so the failing procedure is known. Only the input's field
  // names are logged: its values can be passwords or patient data. The
  // console swallows most rejected writes, so this log is often the only
  // record of why an RPC returned 4xx. `requestId` and `userId` come from the
  // log context the server sets.
  clientInterceptors: [
    onError((error: unknown, { path, input }) => {
      const orpcError =
        error instanceof ORPCError
          ? error
          : new ORPCError('INTERNAL_SERVER_ERROR', { cause: error })
      orpcLogger[resolveLevel(orpcError)]('orpc.procedure.failed', {
        procedure: path.join('.'),
        code: orpcError.code,
        statusCode: orpcError.status,
        issues: toIssueSummaries(orpcError),
        inputFields: describeFields(input),
        ...(orpcError.status >= 500
          ? // The procedure's own error says more than the ORPCError around it.
            { error: orpcError.cause ?? orpcError }
          : { errorMessage: orpcError.message }),
      })
    }),
  ],
})
