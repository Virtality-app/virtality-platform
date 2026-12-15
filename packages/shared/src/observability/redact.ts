export const REDACTED = '[redacted]'

const MAX_FIELD_PATHS = 50
const MAX_FIELD_DEPTH = 3
const MAX_FIELD_NAME_LENGTH = 100

/**
 * Parts of a field name that mark its value as secret. Compared against the
 * name in lower case with `_`, `-` and `.` removed, so `accessToken`,
 * `x-api-key` and `STRIPE_SECRET` all match.
 */
const SECRET_NAME_PARTS = [
  'password',
  'passwd',
  'passphrase',
  'secret',
  'token',
  'credential',
  'authorization',
  'cookie',
  'apikey',
  'privatekey',
]

function isSecretName(name: string) {
  const normalized = name.toLowerCase().replace(/[_\-.]/g, '')
  return SECRET_NAME_PARTS.some((part) => normalized.includes(part))
}

/** `tokenCount: 3` and `hasPassword: true` say nothing secret, so they stay. */
function canHoldSecret(value: unknown) {
  return (
    value !== undefined &&
    value !== null &&
    typeof value !== 'boolean' &&
    typeof value !== 'number'
  )
}

/** Field names in JSON text, also when the text is nested in other JSON. */
const JSON_FIELD_NAME = /"([^"\\]{1,100})\\*"\s*:/g

/**
 * Payloads often arrive as JSON text. Text without a secret field is returned
 * as it came. Text with one that can't be parsed, such as a truncated payload,
 * is dropped whole.
 */
function redactJsonText(text: string): string {
  const hasSecretField = [...text.matchAll(JSON_FIELD_NAME)].some(([, name]) =>
    isSecretName(name ?? ''),
  )
  if (!hasSecretField) return text

  try {
    return JSON.stringify(redactValue(JSON.parse(text), []))
  } catch {
    return REDACTED
  }
}

function redactValue(value: unknown, ancestors: object[]): unknown {
  if (typeof value === 'string') return redactJsonText(value)
  if (typeof value === 'bigint') return value.toString()
  if (typeof value !== 'object' || value === null) return value
  if (ancestors.includes(value)) return '[circular]'

  const path = [...ancestors, value]

  if (value instanceof Error) {
    return { name: value.name, message: value.message, stack: value.stack }
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString()
  }
  if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer) {
    return `[binary ${value.byteLength} bytes]`
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item, path))
  }

  return Object.fromEntries(
    Object.entries(value).map(([name, entry]) => [
      name,
      redactAttribute(name, entry, path),
    ]),
  )
}

/**
 * A copy of `value` that is safe to log: secrets replaced by `[redacted]` at
 * any depth, and nothing left that `JSON.stringify` throws on.
 */
export function redactAttribute(
  name: string,
  value: unknown,
  ancestors: object[] = [],
): unknown {
  if (isSecretName(name) && canHoldSecret(value)) return REDACTED
  return redactValue(value, ancestors)
}

/**
 * The field names in a request input, without any values: enough to see what
 * a caller sent, with no patient data or secrets. Array items share one path
 * (`data[].reps`).
 */
export function describeFields(input: unknown): string[] {
  const paths = new Set<string>()

  const visit = (value: unknown, prefix: string, depth: number) => {
    if (paths.size >= MAX_FIELD_PATHS) return

    if (Array.isArray(value)) {
      const items = value.length > 0 ? value.slice(0, MAX_FIELD_PATHS) : [null]
      for (const item of items) visit(item, `${prefix}[]`, depth)
      return
    }

    const isPlainObject =
      typeof value === 'object' &&
      value !== null &&
      [Object.prototype, null].includes(Object.getPrototypeOf(value))
    const names = isPlainObject ? Object.keys(value as object) : []

    if (names.length === 0 || depth >= MAX_FIELD_DEPTH) {
      if (prefix) paths.add(prefix)
      return
    }

    for (const name of names) {
      const label = name.slice(0, MAX_FIELD_NAME_LENGTH)
      visit(
        (value as Record<string, unknown>)[name],
        prefix ? `${prefix}.${label}` : label,
        depth + 1,
      )
    }
  }

  visit(input, '', 0)
  return [...paths].slice(0, MAX_FIELD_PATHS)
}
