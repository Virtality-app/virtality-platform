'use client'

import { CustomerProfileAccessGate } from '@/components/customer/customer-profile-access-gate'
import { CustomerProfileAssignedVariant } from '@/components/customer/customer-profile-assigned-variant'
import { CustomerProfileAuditTrail } from '@/components/customer/customer-profile-audit-trail'
import { CustomerProfileBillingActions } from '@/components/customer/customer-profile-billing-actions'
import { CustomerProfileRail } from '@/components/customer/customer-profile-rail'
import { CustomerProfileSubscriptions } from '@/components/customer/customer-profile-subscriptions'
import PageHeader from '@/components/layout/page-header'
import { useAdminCustomerProfile } from '@virtality/react-query'

type CustomerProfilePageProps = {
  userId: string
}

export function CustomerProfilePage({ userId }: CustomerProfilePageProps) {
  const { data: profile, isPending, isError } = useAdminCustomerProfile(userId)

  const breadcrumbs = [{ label: 'Customers', href: '/customers' }]

  if (isPending) {
    return (
      <div className='flex flex-col gap-6'>
        <PageHeader breadcrumbs={breadcrumbs} title='Customer' />
        <p className='text-muted-foreground text-sm'>
          Loading customer profile...
        </p>
      </div>
    )
  }

  if (isError || !profile) {
    return (
      <div className='flex flex-col gap-6'>
        <PageHeader breadcrumbs={breadcrumbs} title='Customer' />
        <p className='text-destructive text-sm'>
          Failed to load customer profile.
        </p>
      </div>
    )
  }

  return (
    <div className='flex flex-col gap-6'>
      <PageHeader
        breadcrumbs={breadcrumbs}
        title={profile.name}
        description={profile.email}
      />
      <div className='flex flex-col gap-8 lg:flex-row lg:items-start'>
        <CustomerProfileRail profile={profile} />
        <div className='min-w-0 flex-1 space-y-10'>
          <CustomerProfileAccessGate profile={profile} />
          <CustomerProfileAssignedVariant profile={profile} />
          <CustomerProfileBillingActions profile={profile} />
          <CustomerProfileSubscriptions profile={profile} />
          <CustomerProfileAuditTrail profile={profile} />
        </div>
      </div>
    </div>
  )
}
