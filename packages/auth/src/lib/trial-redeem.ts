import { prisma } from '@virtality/db'
import type { PrismaClient } from '@virtality/db'
import { APIError } from 'better-auth/api'
import type Stripe from 'stripe'
import {
  evaluateTrialRedeemAtSignUp,
  grantActiveTrialToUser,
  issueFreeGrantToUser,
  redeemTrialCodeAfterSignUp,
  routeSignUpCode,
  TRIAL_REDEEM_SIGNUP_WAITLIST_MESSAGE,
  type ConsoleAccessCodeGateReader,
  type TrialRedeemAccessGateIssuer,
  type TrialRedeemConsumeStore,
} from '@virtality/shared/utils'
import {
  logAccessCodeRedeemFailure,
  logAccessCodeRedeemResult,
} from './access-code-log.ts'
import { createPrismaAccessGrantStore } from './access-grant-access.ts'
import { prepareAccessCodeVariant } from './access-code-variant-adapter.ts'
import { consumeAccessCodeAndAssignDevices } from './provisioned-device-ownership.ts'

type AccessGrantStore = ReturnType<typeof createPrismaAccessGrantStore>

export function createAccessGateIssuerFromAccessGrantStore(
  store: AccessGrantStore,
): TrialRedeemAccessGateIssuer {
  return {
    issueFreeGrant: (input) => issueFreeGrantToUser(store, input),
    grantActiveTrial: (input) => grantActiveTrialToUser(store, input),
  }
}

export function createAccessGateReaderFromAccessGrantStore(
  store: AccessGrantStore,
): ConsoleAccessCodeGateReader {
  return {
    hasOpenGrantedAccessGate: async (userId) =>
      (await store.findOpenGrantedAccessGateByUserId(userId)) != null,
    hasOpenTimedAccessGate: async (userId) =>
      (await store.findOpenTimedAccessGateByUserId(userId)) != null,
  }
}

export function createPrismaTrialRedeemConsumeStore(
  client: PrismaClient = prisma,
  stripeClient: Stripe | null = null,
): TrialRedeemConsumeStore {
  const accessGrantStore = createPrismaAccessGrantStore(client)

  return {
    findByCode: (code) =>
      client.trialRedeemCode.findUnique({
        where: { code },
      }),
    // Every outcome that marks the code used also hands its Provisioned
    // Devices to the redeemer (ADR 0011).
    claim: async ({ variant, ...claim }, grant) => {
      const applyVariant = variant
        ? await prepareAccessCodeVariant(stripeClient, variant)
        : null
      return consumeAccessCodeAndAssignDevices(client, claim, (tx) =>
        grant({
          ...createAccessGateIssuerFromAccessGrantStore(
            createPrismaAccessGrantStore(tx),
          ),
          applyVariant: async () =>
            applyVariant ? applyVariant(tx, claim.usedBy) : 'applied',
        }),
      )
    },
    userHasLiveDefaultSubscription: (userId) =>
      accessGrantStore.userHasLiveDefaultSubscription(userId),
  }
}

/** Reads the shared sign-up code field from email body or OAuth additionalData. */
export function readSignUpCodeFromUnknown(source: unknown): string | undefined {
  if (!source || typeof source !== 'object') return undefined
  const record = source as Record<string, unknown>
  const code = record.testerCode ?? record.re
  return typeof code === 'string' ? code : undefined
}

const trialRedeemStore = createPrismaTrialRedeemConsumeStore()

export async function assertTrialRedeemAllowedAtSignUp(
  rawCode: string | null | undefined,
): Promise<void> {
  const gate = await evaluateTrialRedeemAtSignUp(trialRedeemStore, rawCode)
  if (gate.action === 'block') {
    throw new APIError('BAD_REQUEST', { message: gate.message })
  }
  if (gate.action === 'waitlist') {
    throw new APIError('BAD_REQUEST', {
      message: TRIAL_REDEEM_SIGNUP_WAITLIST_MESSAGE,
    })
  }
}

/**
 * Redeems the Access Code a new account signed up with. Needs only the
 * database (and the Stripe catalog for a Plan Variant), never the Stripe
 * customer, so it runs even when creating the customer fails. Never throws:
 * the account exists either way, and failures are logged.
 */
export async function redeemTrialCodeAtSignUp(input: {
  rawCode: string | null | undefined
  userId: string
  stripeClient?: Stripe | null
}): Promise<void> {
  const routed = routeSignUpCode(input.rawCode)
  if (routed.kind !== 'trial_redeem') return

  try {
    const result = await redeemTrialCodeAfterSignUp(
      createPrismaTrialRedeemConsumeStore(prisma, input.stripeClient ?? null),
      {
        code: routed.code,
        userId: input.userId,
      },
    )
    logAccessCodeRedeemResult(input.userId, result)
  } catch (error) {
    logAccessCodeRedeemFailure(input.userId, error)
  }
}
