import { type AccessCodeVariantOutcome } from './access-code-variant.ts'
import {
  TRIAL_REDEEM_CODE_PATTERN,
  getTrialRedeemDisplayStatus,
  type TrialRedeemCodeMode,
  type TrialRedeemCodeRecord,
  type TrialRedeemCodeStore,
} from './trial-redeem-code.ts'

/** Tester Codes share the sign-up field; format locked in #31 / #36. */
export const TESTER_CODE_PATTERN = /^TE-[A-Z0-9]{10}$/i

/** Sign-up block copy buckets; exact marketing strings remain placeholders. */
export const TRIAL_REDEEM_SIGNUP_EXPIRED_MESSAGE = 'Expired [COPY]' as const
export const TRIAL_REDEEM_SIGNUP_ALREADY_USED_MESSAGE =
  'Already used [COPY]' as const
/**
 * Machine signal for well-formatted GO- codes that are not in the store.
 * Clients redirect to the website waitlist; do not show as form copy.
 */
export const TRIAL_REDEEM_SIGNUP_WAITLIST_MESSAGE =
  'TRIAL_REDEEM_WAITLIST_REDIRECT' as const

export type SignUpCodeRoute =
  | { kind: 'none' }
  | { kind: 'tester'; code: string }
  /** Access Code (`GO-`) redeem at sign-up. */
  | { kind: 'trial_redeem'; code: string }

/**
 * Routes the shared sign-up code field by prefix/format.
 * Empty and invalid/non-matching codes are not GO-/TE- routes.
 */
export function routeSignUpCode(
  raw: string | null | undefined,
): SignUpCodeRoute {
  const trimmed = raw?.trim()
  if (!trimmed) return { kind: 'none' }

  if (TRIAL_REDEEM_CODE_PATTERN.test(trimmed)) {
    return { kind: 'trial_redeem', code: trimmed.toUpperCase() }
  }
  if (TESTER_CODE_PATTERN.test(trimmed)) {
    return { kind: 'tester', code: trimmed.toUpperCase() }
  }
  return { kind: 'none' }
}

export type TrialRedeemSignUpGate =
  | { action: 'ignore' }
  | { action: 'waitlist' }
  | { action: 'block'; message: string }
  | { action: 'proceed'; record: TrialRedeemCodeRecord }

export function isTrialRedeemWaitlistRedirect(
  message: string | null | undefined,
): boolean {
  return message === TRIAL_REDEEM_SIGNUP_WAITLIST_MESSAGE
}

/**
 * Sign-up redeem check order:
 * empty → waitlist (no account);
 * invalid format / TE- → ignore (TE- consume stays elsewhere; invalid stays open);
 * well-formatted GO- lookup miss → waitlist (no account);
 * terminal → Already used; derived Expired → Expired; else proceed to issuance.
 */
export async function evaluateTrialRedeemAtSignUp(
  store: Pick<TrialRedeemCodeStore, 'findByCode'>,
  rawCode: string | null | undefined,
  now: Date = new Date(),
): Promise<TrialRedeemSignUpGate> {
  const trimmed = rawCode?.trim()
  if (!trimmed) return { action: 'waitlist' }

  const routed = routeSignUpCode(trimmed)
  if (routed.kind !== 'trial_redeem') return { action: 'ignore' }

  const record = await store.findByCode(routed.code)
  if (!record) return { action: 'waitlist' }

  const displayStatus = getTrialRedeemDisplayStatus(record, now)
  switch (displayStatus) {
    case 'redeemed':
    case 'already_entitled':
      return {
        action: 'block',
        message: TRIAL_REDEEM_SIGNUP_ALREADY_USED_MESSAGE,
      }
    case 'expired':
      return {
        action: 'block',
        message: TRIAL_REDEEM_SIGNUP_EXPIRED_MESSAGE,
      }
    case 'unused':
      return { action: 'proceed', record }
  }
}

export type AccessCodeClaim = {
  id: number
  status: 'redeemed' | 'already_entitled'
  usedBy: string
  usedAt: Date
  /** The code's baked-in Plan Variant, when it has one. */
  variant: string | null
}

/** What a claimed code may write, inside the claim's transaction. */
export type AccessCodeGrantTransaction = TrialRedeemAccessGateIssuer & {
  /** Applies the claim's Plan Variant. Only called when the code has one. */
  applyVariant: () => Promise<AccessCodeVariantOutcome>
}

export type TrialRedeemConsumeStore = Pick<
  TrialRedeemCodeStore,
  'findByCode'
> & {
  /**
   * In one transaction: marks the code used, then runs `grant`. Resolves to
   * null without running it when the code is no longer unused, so two people
   * redeeming at once can't both get access. When `grant` throws, everything
   * rolls back and the code stays unused.
   */
  claim: <T>(
    input: AccessCodeClaim,
    grant: (tx: AccessCodeGrantTransaction) => Promise<T>,
  ) => Promise<{ value: T } | null>
  userHasLiveDefaultSubscription: (userId: string) => Promise<boolean>
}

/** Stripe Subscription statuses treated as already entitled (PRD #41). */
export const TRIAL_REDEEM_ENTITLED_SUBSCRIPTION_STATUSES = [
  'trialing',
  'active',
] as const

/**
 * Issues Access Gates for Access Code redemption at sign-up.
 */
export type TrialRedeemAccessGateIssuer = {
  issueFreeGrant: (input: {
    userId: string
  }) => Promise<{ accessGateId: string }>
  grantActiveTrial: (input: {
    userId: string
    trialDays: number
  }) => Promise<{ accessGateId: string }>
}

/** @deprecated Use `TrialRedeemAccessGateIssuer`. */
export type TrialRedeemAccessGrantIssuer = TrialRedeemAccessGateIssuer

export async function issueAccessGateForCodeMode(
  accessGate: TrialRedeemAccessGateIssuer,
  input: { userId: string; mode: TrialRedeemCodeMode; trialDays: number },
): Promise<{ accessGateId: string }> {
  if (input.mode === 'free_grant') {
    const issued = await accessGate.issueFreeGrant({ userId: input.userId })
    return { accessGateId: issued.accessGateId }
  }

  const issued = await accessGate.grantActiveTrial({
    userId: input.userId,
    trialDays: input.trialDays,
  })
  return { accessGateId: issued.accessGateId }
}

export type RedeemTrialCodeInput = {
  code: string
  userId: string
}

export type RedeemTrialCodeResult =
  | { status: 'ignored' }
  | {
      status: 'redeemed'
      codeId: number
      accessGateId: string
    }
  | { status: 'already_entitled'; codeId: number }
  | {
      status: 'failed'
      codeId: number
      step: 'variant' | 'access_gate' | 'consume'
      error?: unknown
    }

/** Thrown inside a claim to roll it back: the code's plan can't be applied. */
export class AccessCodeVariantRejectedError extends Error {
  readonly outcome: Exclude<AccessCodeVariantOutcome, 'applied'>
  constructor(outcome: Exclude<AccessCodeVariantOutcome, 'applied'>) {
    super(`Access Code Plan Variant ${outcome}`)
    this.name = 'AccessCodeVariantRejectedError'
    this.outcome = outcome
  }
}

/**
 * Claims a code for one user and gives them what it carries, all or nothing.
 * Shared by sign-up and Profile → Billing. Null means someone else used the
 * code first. `accessGateId` is null when the user was already entitled.
 */
export async function claimAccessCode(
  store: Pick<TrialRedeemConsumeStore, 'claim'>,
  input: {
    record: TrialRedeemCodeRecord
    userId: string
    now: Date
    alreadyEntitled: boolean
  },
): Promise<{ accessGateId: string | null } | null> {
  const { record, userId, now, alreadyEntitled } = input
  const variant = record.variant || null
  const claimed = await store.claim(
    {
      id: record.id,
      status: alreadyEntitled ? 'already_entitled' : 'redeemed',
      usedBy: userId,
      usedAt: now,
      variant,
    },
    async (tx) => {
      if (variant) {
        const outcome = await tx.applyVariant()
        if (outcome !== 'applied') {
          throw new AccessCodeVariantRejectedError(outcome)
        }
      }
      if (alreadyEntitled) return null
      const issued = await issueAccessGateForCodeMode(tx, {
        userId,
        mode: record.mode,
        trialDays: record.trialDays,
      })
      return issued.accessGateId
    },
  )
  return claimed && { accessGateId: claimed.value }
}

/**
 * Access-Gate-native redeem: live paid Default subscription consumes as
 * already_entitled; otherwise issue a new Permanent or Timed Access Gate row.
 * Brand-new sign-up accounts cannot yet have a pre-existing Access Gate.
 */
export async function redeemTrialCodeAfterSignUp(
  store: TrialRedeemConsumeStore,
  input: RedeemTrialCodeInput,
  runtime: { now?: () => Date } = {},
): Promise<RedeemTrialCodeResult> {
  const now = runtime.now?.() ?? new Date()
  const gate = await evaluateTrialRedeemAtSignUp(store, input.code, now)
  if (gate.action !== 'proceed') return { status: 'ignored' }

  const codeId = gate.record.id
  const alreadyEntitled = await store.userHasLiveDefaultSubscription(
    input.userId,
  )

  try {
    const claimed = await claimAccessCode(store, {
      record: gate.record,
      userId: input.userId,
      now,
      alreadyEntitled,
    })
    if (!claimed) return { status: 'failed', codeId, step: 'consume' }
    if (claimed.accessGateId === null) {
      return { status: 'already_entitled', codeId }
    }
    return { status: 'redeemed', codeId, accessGateId: claimed.accessGateId }
  } catch (error) {
    const step =
      error instanceof AccessCodeVariantRejectedError
        ? 'variant'
        : 'access_gate'
    return { status: 'failed', codeId, step, error }
  }
}
