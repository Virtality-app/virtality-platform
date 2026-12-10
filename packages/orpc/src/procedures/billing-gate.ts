import {
  parseBooleanFlag,
  resolveBillingFeatureEnabled,
} from '@virtality/shared/utils'

/**
 * Whether the paid gate on VR launch is on. It is the console's rule
 * (`resolveBillingFeatureEnabled` in `@virtality/shared`) fed with the
 * server's environment: `ENV` for the deploy, and `BILLING_FEATURE_ENABLED`,
 * falling back to `NEXT_PUBLIC_BILLING_FEATURE_ENABLED`, for the flag. The
 * first of the two that is a valid flag (`true`/`1`/`false`/`0`) wins; an empty
 * or unrecognised value counts as unset and falls through, like the console's
 * `parseBooleanFlag`.
 */
export function isBillingGateEnforced(
  env: Record<string, string | undefined> = process.env,
): boolean {
  const flag = [
    env.BILLING_FEATURE_ENABLED,
    env.NEXT_PUBLIC_BILLING_FEATURE_ENABLED,
  ].find((value) => parseBooleanFlag(value) !== undefined)
  return resolveBillingFeatureEnabled(env.ENV, flag)
}
