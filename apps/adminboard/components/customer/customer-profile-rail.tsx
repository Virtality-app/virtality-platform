'use client'

import {
  formatCustomerAccessStatus,
  formatCustomerBillingStatus,
  formatCustomerEntitlementSummary,
} from '@/lib/admin-customer-display'
import {
  humanizePlanVariantName,
  type AdminCustomerProfile,
} from '@virtality/shared/utils'
import { ExternalLink } from 'lucide-react'

type CustomerProfileRailProps = {
  profile: AdminCustomerProfile
}

export function CustomerProfileRail({ profile }: CustomerProfileRailProps) {
  return (
    <aside className='bg-muted/30 rounded-xl border lg:sticky lg:top-6 lg:w-80 lg:shrink-0'>
      <div className='space-y-6 p-6'>
        <dl className='grid gap-3 text-sm'>
          <div>
            <dt className='text-muted-foreground'>Access</dt>
            <dd className='font-medium'>
              {formatCustomerAccessStatus(profile.accessStatus)}
            </dd>
          </div>
          <div>
            <dt className='text-muted-foreground'>Billing</dt>
            <dd className='font-medium'>
              {formatCustomerBillingStatus(profile.billingStatus)}
            </dd>
          </div>
          <div>
            <dt className='text-muted-foreground'>Entitlement clock</dt>
            <dd className='font-medium'>
              {formatCustomerEntitlementSummary(profile.entitlement)}
            </dd>
          </div>
          <div>
            <dt className='text-muted-foreground'>VR launch</dt>
            <dd className='font-medium'>
              {profile.entitlement.canLaunchVr ? 'Allowed' : 'Blocked'}
            </dd>
          </div>
          <div>
            <dt className='text-muted-foreground'>Assigned Variant</dt>
            <dd className='font-medium'>
              {humanizePlanVariantName(profile.assignedDefaultVariant)}{' '}
              <span className='text-muted-foreground font-normal'>
                ({profile.assignedDefaultVariant})
              </span>
            </dd>
          </div>
          <div>
            <dt className='text-muted-foreground'>Role</dt>
            <dd className='font-medium'>{profile.role ?? 'user'}</dd>
          </div>
          <div>
            <dt className='text-muted-foreground'>User id</dt>
            <dd className='font-mono text-xs break-all'>{profile.userId}</dd>
          </div>
        </dl>

        <div className='space-y-2 border-t pt-4'>
          <p className='text-sm font-medium'>Stripe</p>
          {profile.stripeLinks.customerUrl ? (
            <a
              href={profile.stripeLinks.customerUrl}
              target='_blank'
              rel='noreferrer'
              className='text-primary flex items-center gap-1 text-sm underline-offset-4 hover:underline'
            >
              Customer <ExternalLink className='size-3.5' />
            </a>
          ) : null}
          {profile.stripeLinks.primarySubscriptionUrl ? (
            <a
              href={profile.stripeLinks.primarySubscriptionUrl}
              target='_blank'
              rel='noreferrer'
              className='text-primary flex items-center gap-1 text-sm underline-offset-4 hover:underline'
            >
              Subscription <ExternalLink className='size-3.5' />
            </a>
          ) : null}
          {!profile.stripeLinks.customerUrl &&
          !profile.stripeLinks.primarySubscriptionUrl ? (
            <p className='text-muted-foreground text-sm'>
              No Stripe links available.
            </p>
          ) : null}
        </div>
      </div>
    </aside>
  )
}
