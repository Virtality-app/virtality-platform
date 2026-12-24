// PROTOTYPE: throwaway. Same shape as a patient's page: facts you tap to change.
'use client'

import { Skeleton } from '@virtality/ui/components/skeleton'
import { useBillingFeatureEnabled } from '@/hooks/use-billing-feature'
import useIsAuthed from '@/hooks/use-is-authed'
import PageFrame from '../shared/page-frame'
import AccountDetails from './account-details'
import PlanSection from './plan-section'
import SignedIn from './signed-in'

const AccountPage = () => {
  const { data } = useIsAuthed()
  const billing = useBillingFeatureEnabled()
  if (!data) {
    return (
      <PageFrame title={<Skeleton className='h-12 w-80' />}>
        <Skeleton className='h-96 w-full' />
      </PageFrame>
    )
  }
  return (
    <PageFrame
      title={<span className='ph-sensitive'>{data.user.name}</span>}
      lead={<span className='ph-sensitive'>{data.user.email}</span>}
    >
      <AccountDetails key={data.user.id} user={data.user} />
      {billing ? <PlanSection /> : null}
      <SignedIn currentToken={data.session.token} />
    </PageFrame>
  )
}

export default AccountPage
