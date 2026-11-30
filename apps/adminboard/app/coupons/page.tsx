import { CouponLibraryWorkspace } from '@/components/coupon-library/coupon-library-workspace'
import PageContainer from '@/components/layout/page-container'
import PageHeader from '@/components/layout/page-header'
import { Suspense } from 'react'

export const dynamic = 'force-dynamic'

type CouponLibraryPageProps = {
  searchParams?: Promise<{ coupon?: string }>
}

const CouponLibraryPage = async ({ searchParams }: CouponLibraryPageProps) => {
  const params = await searchParams
  return (
    <PageContainer>
      <PageHeader
        title='Coupon library'
        description='Reusable Stripe Coupons. Staff apply them as Discounts on clinician Subscriptions; Promotion Codes wrap them so clinicians can redeem them.'
      />
      <Suspense
        fallback={<p className='text-muted-foreground'>Loading Coupons...</p>}
      >
        <CouponLibraryWorkspace initialCouponId={params?.coupon} />
      </Suspense>
    </PageContainer>
  )
}

export default CouponLibraryPage
