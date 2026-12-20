import { beforeEach, describe, expect, it, vi } from 'vitest'

const redeemTrialCodeAfterSignUp = vi.fn()
const logAccessCodeRedeemResult = vi.fn()
const logAccessCodeRedeemFailure = vi.fn()

vi.mock('@virtality/db', () => ({ prisma: {} }))
vi.mock('@virtality/shared/utils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@virtality/shared/utils')>()),
  redeemTrialCodeAfterSignUp,
}))
vi.mock('./access-code-log.ts', () => ({
  logAccessCodeRedeemResult,
  logAccessCodeRedeemFailure,
}))
vi.mock('./access-grant-access.ts', () => ({
  createPrismaAccessGrantStore: () => ({}),
}))
vi.mock('./access-code-variant-adapter.ts', () => ({
  createAccessCodeVariantGateway: () => ({ applyVariant: vi.fn() }),
}))
vi.mock('./provisioned-device-ownership.ts', () => ({
  consumeAccessCodeAndAssignDevices: vi.fn(),
}))

const { redeemTrialCodeAtSignUp } = await import('./trial-redeem.ts')

describe('redeemTrialCodeAtSignUp', () => {
  beforeEach(() => vi.clearAllMocks())

  it('redeems an Access Code without a Stripe client or customer', async () => {
    const result = { status: 'redeemed', codeId: 7, accessGateId: 'g1' }
    redeemTrialCodeAfterSignUp.mockResolvedValue(result)

    await redeemTrialCodeAtSignUp({
      rawCode: 'go-abcde12345',
      userId: 'u1',
      stripeClient: null,
    })

    expect(redeemTrialCodeAfterSignUp).toHaveBeenCalledOnce()
    expect(logAccessCodeRedeemResult).toHaveBeenCalledWith('u1', result)
  })

  it('ignores a sign-up without an Access Code', async () => {
    await redeemTrialCodeAtSignUp({ rawCode: '', userId: 'u1' })
    expect(redeemTrialCodeAfterSignUp).not.toHaveBeenCalled()
  })

  it('logs instead of failing the sign-up when redemption throws', async () => {
    const error = new Error('database is gone')
    redeemTrialCodeAfterSignUp.mockRejectedValue(error)

    await expect(
      redeemTrialCodeAtSignUp({ rawCode: 'GO-ABCDE12345', userId: 'u1' }),
    ).resolves.toBeUndefined()
    expect(logAccessCodeRedeemFailure).toHaveBeenCalledWith('u1', error)
  })
})
