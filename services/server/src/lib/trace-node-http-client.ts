import { subscribe, unsubscribe } from 'node:diagnostics_channel'
import type { ClientRequest, IncomingMessage } from 'node:http'
import {
  SpanKind,
  SpanStatusCode,
  context,
  trace,
  type Span,
} from '@opentelemetry/api'

type Message = {
  request: ClientRequest
  response?: IncomingMessage
  error?: Error
}

/**
 * Traces requests made with `node:http`, which the Stripe and S3 clients use.
 *
 * The official instrumentation replaces functions of `node:http`, and for ES
 * modules that needs a loader around every import. Node reports the same
 * moments on these channels.
 */
export function traceNodeHttpClient() {
  const spans = new WeakMap<ClientRequest, Span>()

  const onCreated = (message: unknown) => {
    const { request } = message as Message
    // Only as a step of a request: exporters and scheduled jobs stay out.
    if (!trace.getSpan(context.active())) return

    const span = trace
      .getTracer('node-http-client')
      .startSpan(`${request.method} ${request.host}`, {
        kind: SpanKind.CLIENT,
        attributes: {
          'http.request.method': request.method,
          'server.address': request.host,
          // Query strings can hold tokens and email addresses.
          'url.path': request.path.split('?')[0],
        },
      })
    spans.set(request, span)
  }

  const onFinished = (message: unknown) => {
    const { request, response } = message as Message
    const span = spans.get(request)
    if (!span) return
    const status = response?.statusCode
    if (status !== undefined) {
      span.setAttribute('http.response.status_code', status)
      if (status >= 400) span.setStatus({ code: SpanStatusCode.ERROR })
    }
    span.end()
  }

  const onError = (message: unknown) => {
    const { request, error } = message as Message
    const span = spans.get(request)
    if (!span) return
    span.setAttribute('error.type', error?.name ?? 'Error')
    span.setStatus({ code: SpanStatusCode.ERROR })
    span.end()
  }

  const listeners = {
    'http.client.request.created': onCreated,
    'http.client.response.finish': onFinished,
    'http.client.request.error': onError,
  }
  for (const [channel, listener] of Object.entries(listeners)) {
    subscribe(channel, listener)
  }
  return () => {
    for (const [channel, listener] of Object.entries(listeners)) {
      unsubscribe(channel, listener)
    }
  }
}
