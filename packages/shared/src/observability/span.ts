import {
  SpanKind,
  SpanStatusCode,
  trace,
  type Attributes,
} from '@opentelemetry/api'

import { describeError } from './error.js'

/**
 * Times `work` as a step of the current request's trace. Where tracing is not
 * started, it only runs `work`.
 */
export function withSpan<Result>(
  name: string,
  attributes: Attributes,
  work: () => Promise<Result>,
): Promise<Result> {
  const tracer = trace.getTracer('virtality')
  return tracer.startActiveSpan(
    name,
    { kind: SpanKind.CLIENT, attributes },
    async (span) => {
      try {
        return await work()
      } catch (error) {
        // The message stays in the log line: it can hold an email address.
        span.setStatus({ code: SpanStatusCode.ERROR })
        span.setAttribute(
          'error.type',
          describeError(error).errorName ?? 'unknown',
        )
        throw error
      } finally {
        span.end()
      }
    },
  )
}
