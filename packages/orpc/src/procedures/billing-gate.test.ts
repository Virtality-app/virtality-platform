import { describe, expect, it } from 'vitest'
import { isBillingGateEnforced } from './billing-gate.ts'

describe('isBillingGateEnforced', () => {
  it.each([
    [{ ENV: 'development' }, true],
    [{ ENV: 'preview' }, true],
    [{}, true],
    [{ ENV: 'production' }, false],
    [{ ENV: 'production', BILLING_FEATURE_ENABLED: 'true' }, true],
    [{ ENV: 'production', NEXT_PUBLIC_BILLING_FEATURE_ENABLED: '1' }, true],
    [{ ENV: 'preview', BILLING_FEATURE_ENABLED: 'false' }, false],
    [{ ENV: 'preview', BILLING_FEATURE_ENABLED: 'maybe' }, true],
    [
      {
        ENV: 'production',
        BILLING_FEATURE_ENABLED: '',
        NEXT_PUBLIC_BILLING_FEATURE_ENABLED: 'true',
      },
      true,
    ],
    [{ ENV: 'production', BILLING_FEATURE_ENABLED: '' }, false],
  ])('%j -> %s', (env, enforced) => {
    expect(isBillingGateEnforced(env)).toBe(enforced)
  })
})
