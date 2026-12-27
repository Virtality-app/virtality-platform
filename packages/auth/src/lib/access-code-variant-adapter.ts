import type { Prisma } from '@virtality/db'
import {
  applyAccessCodeVariant,
  resolvePlanVariantPair,
  sparseAssignedPlanVariantWrite,
  type AccessCodeVariantOutcome,
} from '@virtality/shared/utils'
import type Stripe from 'stripe'
import { createPrismaAssignPlanVariantStore } from './assign-plan-variant.ts'
import { readPlanVariantCatalogFresh } from './plan-variant-catalog-adapter.ts'

export class AccessCodeVariantNameInvalidError extends Error {
  constructor(variantName: string) {
    super(`"${variantName}" is not a complete monthly+yearly Plan Variant.`)
    this.name = 'AccessCodeVariantNameInvalidError'
  }
}

/**
 * Validates a Plan Variant name against the live catalog at code-creation
 * time and returns the sparse-written value to store on the code (`null`
 * for `basic`).
 */
export async function resolveAccessCodeVariantName(
  stripeClient: Stripe | null,
  variantName: string,
): Promise<string | null> {
  const catalog = await readPlanVariantCatalogFresh(stripeClient)
  const resolved = resolvePlanVariantPair(catalog, variantName)
  if (!resolved.ok) {
    throw new AccessCodeVariantNameInvalidError(variantName)
  }
  return sparseAssignedPlanVariantWrite(resolved.pair.name)
}

/**
 * Redemption-side variant applier: fresh Stripe-backed catalog + the same
 * Prisma store manual assignment uses, minus the audit/reason requirement.
 * Reads Stripe up front, so the returned write is safe inside a transaction.
 */
export async function prepareAccessCodeVariant(
  stripeClient: Stripe | null,
  variantName: string,
): Promise<
  (
    tx: Prisma.TransactionClient,
    userId: string,
  ) => Promise<AccessCodeVariantOutcome>
> {
  const catalog = await readPlanVariantCatalogFresh(stripeClient)
  return (tx, userId) =>
    applyAccessCodeVariant(createPrismaAssignPlanVariantStore(tx), catalog, {
      userId,
      variantName,
    })
}
