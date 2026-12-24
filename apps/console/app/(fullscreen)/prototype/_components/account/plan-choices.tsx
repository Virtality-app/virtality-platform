// PROTOTYPE: throwaway. Monthly or yearly, side by side, price first.
/* eslint-disable i18next/no-literal-string */
import { Button } from '@virtality/ui/components/button'
import { BillingCompareAtMonthlyPrice } from '@/app/(app)/user/[id]/profile/_components/billing-compare-at-monthly-price'
import { BillingCompareAtYearlyPrice } from '@/app/(app)/user/[id]/profile/_components/billing-compare-at-yearly-price'
import { profileBillingCardActiveAction } from '@/lib/profile-billing'
import type { Billing } from './plan-section'

const PlanChoices = ({ billing }: { billing: Billing }) => {
  const { cardDisplay, prices, standing } = billing
  if (!cardDisplay || !prices) {
    return (
      <p className='text-muted-foreground px-2 py-4'>
        Prices can’t be shown right now. Try again in a few minutes.
      </p>
    )
  }
  return (
    <div className='grid divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0'>
      {(['month', 'year'] as const).map((interval) => {
        const checkout = billing.showPlanCardCheckout
          ? profileBillingCardActiveAction(billing.planCardActionFor(interval))
          : null
        const yours = standing.entitled && standing.billingInterval === interval
        return (
          <div
            key={interval}
            className='flex flex-col items-start gap-4 px-2 py-5 sm:px-6 sm:first:pl-2'
          >
            <p className='font-medium'>
              {interval === 'month' ? 'Pay monthly' : 'Pay yearly'}
              <span className='text-muted-foreground font-normal'>
                {yours
                  ? ', your plan now'
                  : interval === 'year' && prices.yearlySavingsLabel
                    ? `, ${prices.yearlySavingsLabel}`
                    : ''}
              </span>
            </p>
            {interval === 'month' ? (
              <BillingCompareAtMonthlyPrice rows={cardDisplay.monthlyRows} />
            ) : (
              <BillingCompareAtYearlyPrice rows={cardDisplay.yearlyRows} />
            )}
            {checkout ? (
              <Button
                variant='outline'
                className='mt-auto h-11 text-base'
                disabled={billing.planCardCheckoutPending != null}
                onClick={() => billing.handlePlanCardCheckout(interval)}
              >
                {billing.planCardCheckoutPending === interval
                  ? checkout.pendingLabel
                  : checkout.label}
              </Button>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

export default PlanChoices
