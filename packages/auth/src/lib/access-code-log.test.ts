import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ConsoleAccessCodeAlreadyUsedError } from '@virtality/shared/utils'

const billingLogger = { info: vi.fn(), error: vi.fn() }
vi.mock('./loggers.ts', () => ({ billingLogger }))

const { logAccessCodeRedeemFailure, logAccessCodeRedeemResult } =
  await import('./access-code-log.ts')

describe('access code logs', () => {
  beforeEach(() => vi.clearAllMocks())

  it('logs a code lost at sign-up as an error, with the step', () => {
    const error = new Error('boom')
    logAccessCodeRedeemResult('u1', {
      status: 'failed',
      codeId: 7,
      step: 'access_gate',
      error,
    })
    expect(billingLogger.error).toHaveBeenCalledWith(
      'billing.access_code.redeem.failed',
      { userId: 'u1', codeId: 7, step: 'access_gate', error },
    )
  })

  it('logs a used code at sign-in as info', () => {
    logAccessCodeRedeemFailure('u1', new ConsoleAccessCodeAlreadyUsedError())
    expect(billingLogger.error).not.toHaveBeenCalled()
    expect(billingLogger.info).toHaveBeenCalledWith(
      'billing.access_code.redeem.skipped',
      { userId: 'u1', reason: 'ConsoleAccessCodeAlreadyUsedError' },
    )
  })

  it('logs any other failure at sign-in as an error', () => {
    const error = new TypeError('boom')
    logAccessCodeRedeemFailure('u1', error)
    expect(billingLogger.error).toHaveBeenCalledWith(
      'billing.access_code.redeem.failed',
      { userId: 'u1', error },
    )
  })
})
