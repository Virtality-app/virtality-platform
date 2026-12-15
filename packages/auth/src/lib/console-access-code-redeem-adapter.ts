import { prisma } from '@virtality/db'
import type { PrismaClient } from '@virtality/db'
import { redeemAccessCodeOnProfile } from '@virtality/shared/utils'
import type Stripe from 'stripe'
import { billingLogger } from './loggers.ts'
import {
  createPrismaTrialRedeemConsumeStore,
  createProfileAccessGateIssuerFromAccessGrantStore,
} from './trial-redeem.ts'
import { createPrismaAccessGrantStore } from './access-grant-access.ts'

type ConsoleAccessCodeDeps = {
  prisma?: PrismaClient
  stripeClient: Stripe | null
}

export async function redeemAccessCodeForUser(
  input: { userId: string; code: string },
  deps: ConsoleAccessCodeDeps,
) {
  const client = deps.prisma ?? prisma
  const accessGrantStore = createPrismaAccessGrantStore(client)
  const store = createPrismaTrialRedeemConsumeStore(client, deps.stripeClient)
  const accessGate =
    createProfileAccessGateIssuerFromAccessGrantStore(accessGrantStore)

  const result = await redeemAccessCodeOnProfile(store, accessGate, {
    userId: input.userId,
    code: input.code,
  })
  billingLogger.info('billing.access_code.redeemed', {
    userId: input.userId,
    codeId: result.codeId,
    effect: result.effect,
  })
  return result
}
