/**
 * Parse a `true`/`false` (or `1`/`0`) build-time flag. Anything else,
 * including unset and the empty string, is `undefined` so callers can fall
 * back to a default.
 */
export function parseBooleanFlag(
  value: string | undefined,
): boolean | undefined {
  const normalized = value?.trim().toLowerCase()
  if (normalized === 'true' || normalized === '1') return true
  if (normalized === 'false' || normalized === '0') return false
  return undefined
}

/**
 * Whether billing (and the paid gate on VR launch) is on: on for every
 * non-production deploy, off on the live site, unless the flag says
 * otherwise. The console and the API server both call this, so the gate
 * cannot drift between them.
 */
export function resolveBillingFeatureEnabled(
  env: string | undefined,
  flag: string | undefined,
): boolean {
  const override = parseBooleanFlag(flag)
  if (override !== undefined) return override
  return env !== 'production'
}
