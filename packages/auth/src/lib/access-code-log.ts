import {
  ConsoleAccessCodeAlreadyUsedError,
  ConsoleAccessCodeExpiredError,
  ConsoleAccessCodeInvalidError,
  type RedeemTrialCodeResult,
} from '@virtality/shared/utils'
import { billingLogger } from './loggers.ts'

const STALE_CODE_ERRORS = [
  ConsoleAccessCodeAlreadyUsedError,
  ConsoleAccessCodeExpiredError,
  ConsoleAccessCodeInvalidError,
]

/** Sign-up: the account exists either way, so the visitor sees no error. */
export function logAccessCodeRedeemResult(
  userId: string,
  result: RedeemTrialCodeResult,
) {
  if (result.status === 'failed') {
    billingLogger.error('billing.access_code.redeem.failed', {
      userId,
      codeId: result.codeId,
      step: result.step,
      error: result.error,
    })
    return
  }
  if (result.status === 'ignored') {
    billingLogger.info('billing.access_code.redeem.skipped', { userId })
    return
  }
  billingLogger.info('billing.access_code.redeemed', {
    userId,
    codeId: result.codeId,
    effect: result.status,
  })
}

/** Sign-in: the link's code is often used already, which is fine. */
export function logAccessCodeRedeemFailure(userId: string, error: unknown) {
  if (STALE_CODE_ERRORS.some((StaleError) => error instanceof StaleError)) {
    billingLogger.info('billing.access_code.redeem.skipped', {
      userId,
      reason: (error as Error).name,
    })
    return
  }
  billingLogger.error('billing.access_code.redeem.failed', { userId, error })
}
