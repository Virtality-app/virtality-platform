// PROTOTYPE: throwaway. Your plan in one sentence. Prices, checkout and codes
// are today's real billing.
/* eslint-disable i18next/no-literal-string */
import { useState } from 'react'
import { Button } from '@virtality/ui/components/button'
import { Skeleton } from '@virtality/ui/components/skeleton'
import { PromoRedeemSection } from '@/app/(app)/user/[id]/profile/_components/promo-redeem-section'
import { useBillingCopy } from '@/app/(app)/user/[id]/profile/_components/use-billing-copy'
import { useBillingTab } from '@/app/(app)/user/[id]/profile/_components/use-billing-tab'
import {
  profileBillingStatusDetail,
  profileBillingStatusHeadline,
} from '@/lib/profile-billing'
import OpenRow from '../shared/open-row'
import Section from '../shared/section'
import PlanChoices from './plan-choices'
import PlanDialogs from './plan-dialogs'

export type Billing = ReturnType<typeof useBillingTab>

const PlanSection = () => {
  const copy = useBillingCopy()
  const billing = useBillingTab()
  const [codeOpen, setCodeOpen] = useState(false)

  if (billing.isStandingPending || billing.isCatalogPending)
    return <Skeleton className='h-48' />
  const messages = [
    billing.pendingCancellationBanner,
    billing.pendingPlanChangeBanner,
    billing.redeemSuccessMessage,
  ].filter(Boolean)

  return (
    <Section title='Your plan'>
      <div className='flex flex-wrap items-center justify-between gap-4 px-2 py-4'>
        <div className='min-w-0'>
          <p className='text-lg font-medium'>
            {profileBillingStatusHeadline(
              copy,
              billing.standing,
              billing.productName,
            )}
          </p>
          <p className='text-muted-foreground'>
            {profileBillingStatusDetail(
              copy,
              billing.standing,
              billing.productName,
            )}
          </p>
          {messages.map((message) => (
            <p key={String(message)} role='status' className='mt-2'>
              {message}
            </p>
          ))}
        </div>
        {billing.cta ? (
          <Button
            variant='outline'
            className='h-11 text-base'
            disabled={billing.portalPending}
            onClick={() => void billing.handlePrimaryCta()}
          >
            {billing.portalPending ? 'Opening' : billing.cta}
          </Button>
        ) : null}
      </div>
      <PlanChoices billing={billing} />
      <OpenRow
        label='Code'
        value={billing.appliedPromoCode}
        empty='Have a code?'
        open={codeOpen || Boolean(billing.redeemError)}
        onToggle={() => setCodeOpen(!codeOpen)}
      >
        <div className='max-w-lg [&>div]:border-0 [&>div]:pt-0'>
          <PromoRedeemSection
            discount={billing.discount}
            hasEligibleSubscription={billing.hasEligibleSubscription}
            pendingHoldCode={billing.pendingHoldCode}
            staffBlocked={billing.staffBlocked}
            successFlash={billing.removeSuccess}
            redeemError={billing.redeemError}
            redeeming={billing.redeeming}
            onRemove={() => billing.setRemoveOpen(true)}
            onCancelPending={() => void billing.handleCancelPendingHold()}
            cancelPendingPending={billing.cancelPendingPending}
            onRedeem={billing.handleRedeem}
            code={billing.promoCode}
            onCodeChange={billing.setPromoCode}
          />
        </div>
      </OpenRow>
      <PlanDialogs billing={billing} />
    </Section>
  )
}

export default PlanSection
