import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http'
import { registerInstrumentations } from '@opentelemetry/instrumentation'
import { UndiciInstrumentation } from '@opentelemetry/instrumentation-undici'
import {
  BatchSpanProcessor,
  NodeTracerProvider,
  type SpanProcessor,
} from '@opentelemetry/sdk-trace-node'
import { PrismaInstrumentation } from '@prisma/instrumentation'
import {
  createServiceResource,
  resolveServiceIdentity,
} from '@virtality/shared/observability'
import { traceNodeHttpClient } from './trace-node-http-client.ts'

/**
 * Records one trace per API request: `createRequestLog` starts it, and the
 * database, `fetch`, Node HTTP (Stripe, S3) and email add their steps.
 *
 * Returns the function that sends what is left and stops.
 */
export function startTracing(
  spanProcessor: SpanProcessor = new BatchSpanProcessor(
    new OTLPTraceExporter(),
  ),
): () => Promise<void> {
  if (process.env.OTEL_TRACES_ENABLED === 'false') return async () => {}

  const provider = new NodeTracerProvider({
    resource: createServiceResource(
      resolveServiceIdentity({ serviceName: 'server' }),
    ),
    spanProcessors: [spanProcessor],
  })
  // No propagator: our trace ids would otherwise go to Cloudflare and others.
  provider.register({ propagator: null })

  const stopInstrumentations = registerInstrumentations({
    tracerProvider: provider,
    instrumentations: [
      new PrismaInstrumentation({
        ignoreSpanTypes: [/serialize/, /compile/, /connect$/],
      }),
      new UndiciInstrumentation({
        requireParentforSpans: true,
        // Query strings can hold tokens and email addresses.
        requestHook: (span, { origin, path }) => {
          span.setAttribute('url.full', `${origin}${path.split('?')[0]}`)
          span.setAttribute('url.query', '')
        },
      }),
    ],
  })
  const stopNodeHttpClient = traceNodeHttpClient()

  return async () => {
    stopInstrumentations()
    stopNodeHttpClient()
    await provider.shutdown()
  }
}
