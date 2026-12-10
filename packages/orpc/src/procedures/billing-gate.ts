/**
 * Whether the paid gate on VR launch is on. The console decides its `canLaunchVr`
 * with the same rule (`apps/console/lib/billing-feature.ts`): the gate applies
 * on every non-production deploy and not on the live site, unless the billing
 * flag says otherwise. Set `BILLING_FEATURE_ENABLED` on the server to the same
 * value as the console's `NEXT_PUBLIC_BILLING_FEATURE_ENABLED`.
 */
export function isBillingGateEnforced(
  env: Record<string, string | undefined> = process.env,
): boolean {
  const flag = (
    env.BILLING_FEATURE_ENABLED ?? env.NEXT_PUBLIC_BILLING_FEATURE_ENABLED
  )
    ?.trim()
    .toLowerCase()
  if (flag === 'true' || flag === '1') return true
  if (flag === 'false' || flag === '0') return false
  return env.ENV !== 'production'
}
