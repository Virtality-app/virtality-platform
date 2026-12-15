import { SeverityNumber } from '@opentelemetry/api-logs'
import { OTLPLogExporter } from '@opentelemetry/exporter-logs-otlp-http'
import {
  BatchLogRecordProcessor,
  LoggerProvider,
} from '@opentelemetry/sdk-logs'

import { getLogContext } from './context.js'
import { describeError } from './error.js'
import { shutdownMetrics } from './metrics.js'
import { redactAttribute } from './redact.js'
import { createServiceResource, resolveServiceIdentity } from './resource.js'

export { createAppMeter, shutdownMetrics } from './metrics.js'
export type { AppMeter, MeterOptions } from './metrics.js'
export { extendLogContext, runWithLogContext } from './context.js'
export { exitOnCrash } from './crash.js'
export { describeError } from './error.js'
export type { ErrorAttributes } from './error.js'
export { logNextRequestError } from './next-request-error.js'
export { describeFields } from './redact.js'
export { createServiceResource, resolveServiceIdentity } from './resource.js'
export { withSpan } from './span.js'
type LogLevel = 'debug' | 'info' | 'warn' | 'error'

type PrimitiveLogValue = boolean | number | string

export type LogAttributes = Record<string, unknown>

export type LoggerOptions = {
  serviceName: string
  serviceNamespace?: string
  serviceVersion?: string
  defaultAttributes?: LogAttributes
}

type LoggerMethod = (
  event: string,
  attributes?: LogAttributes,
  message?: string,
) => void

export type AppLogger = {
  debug: LoggerMethod
  info: LoggerMethod
  warn: LoggerMethod
  error: LoggerMethod
  child: (attributes: LogAttributes) => AppLogger
}

type RuntimeState = {
  provider?: LoggerProvider
  otelLogger?: ReturnType<LoggerProvider['getLogger']>
  logLevel: LogLevel
  serviceName: string
  serviceNamespace: string
  serviceVersion: string
  deploymentEnvironment: string
}

declare global {
  var __virtalityObservabilityRuntime__: Map<string, RuntimeState> | undefined
}

const LOG_LEVELS: LogLevel[] = ['debug', 'info', 'warn', 'error']

const DEFAULT_LOG_LEVEL: LogLevel = 'debug'
// Loki rejects records whose attributes are too large (64 KB by default).
const MAX_TEXT_LENGTH = 8_000
function getRuntimeRegistry() {
  globalThis.__virtalityObservabilityRuntime__ ??= new Map()
  return globalThis.__virtalityObservabilityRuntime__
}

function resolveLogLevel(value?: string): LogLevel {
  if (!value) return DEFAULT_LOG_LEVEL

  const normalized = value.trim().toLowerCase()
  return LOG_LEVELS.includes(normalized as LogLevel)
    ? (normalized as LogLevel)
    : DEFAULT_LOG_LEVEL
}

function shouldEmit(level: LogLevel, minLevel: LogLevel) {
  return LOG_LEVELS.indexOf(level) >= LOG_LEVELS.indexOf(minLevel)
}

function truncate(text: string) {
  return text.length > MAX_TEXT_LENGTH
    ? `${text.slice(0, MAX_TEXT_LENGTH)}… [${text.length} characters]`
    : text
}

function isPrimitive(value: unknown): value is PrimitiveLogValue {
  return ['boolean', 'number', 'string'].includes(typeof value)
}

function normalizeAttributeValue(
  value: unknown,
): PrimitiveLogValue | PrimitiveLogValue[] | undefined {
  if (value === undefined) return undefined
  if (value === null) return 'null'
  if (typeof value === 'string') return truncate(value)
  if (isPrimitive(value)) return value

  const text = JSON.stringify(value)
  if (text === undefined) return undefined
  if (
    Array.isArray(value) &&
    value.every(isPrimitive) &&
    text.length <= MAX_TEXT_LENGTH
  ) {
    return value
  }
  return truncate(text)
}

/**
 * Later sources win, but an `undefined` never hides a value: a call that
 * passes `userId: undefined` keeps the one from the log context.
 */
function mergeAttributes(...sources: LogAttributes[]): LogAttributes {
  const merged: LogAttributes = {}
  for (const source of sources) {
    for (const [key, value] of Object.entries(source)) {
      if (value !== undefined) merged[key] = value
    }
  }
  return merged
}

/** Replaces `error` with `errorName`, `errorMessage`, `errorCode` and so on. */
function expandError({ error, ...attributes }: LogAttributes): LogAttributes {
  if (error === undefined || error === null) return attributes
  return mergeAttributes(describeError(error), attributes)
}

function normalizeAttributes(attributes: LogAttributes) {
  const normalized: Record<string, PrimitiveLogValue | PrimitiveLogValue[]> = {}

  for (const [key, value] of Object.entries(expandError(attributes))) {
    const normalizedValue = normalizeAttributeValue(redactAttribute(key, value))
    if (normalizedValue !== undefined) {
      normalized[key] = normalizedValue
    }
  }

  return normalized
}

function getRuntimeState(options: LoggerOptions): RuntimeState {
  const { serviceNamespace, serviceVersion, deploymentEnvironment } =
    resolveServiceIdentity(options)
  const cacheKey = `${serviceNamespace}:${options.serviceName}:${deploymentEnvironment}`

  const registry = getRuntimeRegistry()
  const existing = registry.get(cacheKey)

  if (existing) {
    return existing
  }

  const logLevel = resolveLogLevel(process.env.OTEL_LOG_LEVEL)
  const shouldEnableOtel = process.env.OTEL_LOGS_ENABLED !== 'false'
  const resource = createServiceResource({
    serviceName: options.serviceName,
    serviceNamespace,
    serviceVersion,
    deploymentEnvironment,
  })

  let provider: LoggerProvider | undefined
  let otelLogger: ReturnType<LoggerProvider['getLogger']> | undefined

  if (shouldEnableOtel) {
    provider = new LoggerProvider({
      resource,
      processors: [new BatchLogRecordProcessor(new OTLPLogExporter())],
    })
    otelLogger = provider.getLogger(options.serviceName, serviceVersion)
  }

  const runtimeState: RuntimeState = {
    provider,
    otelLogger,
    logLevel,
    serviceName: options.serviceName,
    serviceNamespace,
    serviceVersion,
    deploymentEnvironment,
  }

  registry.set(cacheKey, runtimeState)
  return runtimeState
}

function writeStdoutLog(
  runtime: RuntimeState,
  level: LogLevel,
  event: string,
  message: string | undefined,
  attributes: LogAttributes,
) {
  const payload = {
    ...attributes,
    ts: new Date().toISOString(),
    level,
    event,
    message: message ?? event,
    'service.name': runtime.serviceName,
    'service.namespace': runtime.serviceNamespace,
    'service.version': runtime.serviceVersion,
    'deployment.environment.name': runtime.deploymentEnvironment,
  }

  const line =
    runtime.deploymentEnvironment === 'development'
      ? JSON.stringify(payload, null, 2)
      : JSON.stringify(payload)

  console.log(line)
}

function emitOtelLog(
  runtime: RuntimeState,
  level: LogLevel,
  event: string,
  message: string | undefined,
  attributes: Record<string, PrimitiveLogValue | PrimitiveLogValue[]>,
) {
  if (!runtime.otelLogger) return

  const severityMap: Record<LogLevel, SeverityNumber> = {
    debug: SeverityNumber.DEBUG,
    info: SeverityNumber.INFO,
    warn: SeverityNumber.WARN,
    error: SeverityNumber.ERROR,
  }

  runtime.otelLogger.emit({
    severityNumber: severityMap[level],
    severityText: level.toUpperCase(),
    body: message ?? event,
    timestamp: Date.now(),
    attributes: {
      ...attributes,
      event,
    },
  })
}

const VERCEL_REQUEST_CONTEXT = Symbol.for('@vercel/request-context')

type VercelRequestContext = {
  get?: () => { waitUntil?: (promise: Promise<unknown>) => void } | undefined
}

/**
 * Vercel freezes a function once it has responded, before the batch timer
 * fires, and the records are lost. `waitUntil` keeps it alive until they are
 * sent. This is the hook `waitUntil` from `@vercel/functions` uses.
 */
function flushBeforeFreeze(runtime: RuntimeState) {
  const context = (globalThis as Record<symbol, unknown>)[
    VERCEL_REQUEST_CONTEXT
  ] as VercelRequestContext | undefined
  const waitUntil = context?.get?.()?.waitUntil
  if (!waitUntil || !runtime.provider) return
  waitUntil(runtime.provider.forceFlush().catch(() => {}))
}

function buildLogger(
  runtime: RuntimeState,
  defaultAttributes: LogAttributes = {},
): AppLogger {
  const emit = (
    level: LogLevel,
    event: string,
    attributes: LogAttributes = {},
    message?: string,
  ) => {
    if (!shouldEmit(level, runtime.logLevel)) {
      return
    }

    // A log line must never break the request it describes.
    try {
      const normalizedAttributes = normalizeAttributes(
        mergeAttributes(getLogContext(), defaultAttributes, attributes),
      )

      writeStdoutLog(runtime, level, event, message, normalizedAttributes)
      emitOtelLog(runtime, level, event, message, normalizedAttributes)
      flushBeforeFreeze(runtime)
    } catch (error) {
      console.error(`Could not write log "${event}"`, error)
    }
  }

  return {
    debug: (event, attributes, message) =>
      emit('debug', event, attributes, message),
    info: (event, attributes, message) =>
      emit('info', event, attributes, message),
    warn: (event, attributes, message) =>
      emit('warn', event, attributes, message),
    error: (event, attributes, message) =>
      emit('error', event, attributes, message),
    child: (attributes) =>
      buildLogger(runtime, {
        ...defaultAttributes,
        ...attributes,
      }),
  }
}

export function createAppLogger(options: LoggerOptions): AppLogger {
  const runtime = getRuntimeState(options)
  return buildLogger(runtime, options.defaultAttributes)
}

export async function shutdownObservability() {
  const registry = getRuntimeRegistry()

  await Promise.all([
    shutdownMetrics(),
    ...[...registry.values()].map(async (runtime) => {
      if (!runtime.provider) return
      await runtime.provider.shutdown()
    }),
  ])
}

export function createRequestId() {
  return crypto.randomUUID()
}

export const OBSERVABILITY_ENV_KEYS = {
  deploymentEnvironment: 'OTEL_DEPLOYMENT_ENVIRONMENT',
  logLevel: 'OTEL_LOG_LEVEL',
  logsEnabled: 'OTEL_LOGS_ENABLED',
  metricsEnabled: 'OTEL_METRICS_ENABLED',
  tracesEnabled: 'OTEL_TRACES_ENABLED',
  metricExportInterval: 'OTEL_METRIC_EXPORT_INTERVAL',
  otlpEndpoint: 'OTEL_EXPORTER_OTLP_ENDPOINT',
  otlpLogsEndpoint: 'OTEL_EXPORTER_OTLP_LOGS_ENDPOINT',
  otlpMetricsEndpoint: 'OTEL_EXPORTER_OTLP_METRICS_ENDPOINT',
} as const
