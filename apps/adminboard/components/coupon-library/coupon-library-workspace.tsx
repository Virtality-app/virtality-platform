'use client'

import ContentSkeleton from '@/components/shared/content-skeleton'
import EmptyState from '@/components/shared/empty-state'
import ErrorState from '@/components/shared/error-state'
import { CreateLibraryCouponDialog } from '@/components/coupon-library/create-library-coupon-dialog'
import { CouponLibraryTopRail } from '@/components/coupon-library/coupon-library-top-rail'
import { CouponSelectedDetail } from '@/components/coupon-library/coupon-selected-detail'
import { useCouponLibraryWorkspaceState } from '@/components/coupon-library/use-coupon-library-workspace'
import { Button } from '@/components/ui/button'
import {
  formatCouponDiscount,
  formatCouponDuration,
} from '@/lib/coupon-library-display'
import { PlusSquare, TicketPercent } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'

type CouponLibraryWorkspaceProps = {
  initialCouponId?: string
}

export function CouponLibraryWorkspace({
  initialCouponId,
}: CouponLibraryWorkspaceProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const {
    couponList,
    couponsPending,
    couponsFailure,
    selectedCouponId,
    selectedCoupon,
    setSelectedCouponId,
    promotionCodes,
    promotionCodesPending,
    promotionCodesFailure,
    codeStats,
  } = useCouponLibraryWorkspaceState(initialCouponId)
  const [createCouponOpen, setCreateCouponOpen] = useState(false)
  const [createPromoOpen, setCreatePromoOpen] = useState(false)
  const [couponSearch, setCouponSearch] = useState('')
  const [couponStatusFilters, setCouponStatusFilters] = useState<string[]>([])

  const filteredCoupons = useMemo(() => {
    let list = couponList

    if (couponStatusFilters.length > 0) {
      list = list.filter((coupon) => {
        const status = coupon.archived ? 'archived' : 'active'
        return couponStatusFilters.includes(status)
      })
    }

    const query = couponSearch.trim().toLowerCase()
    if (query) {
      list = list.filter((coupon) => {
        const haystack = [
          coupon.name ?? '',
          coupon.id,
          formatCouponDiscount(coupon),
          formatCouponDuration(coupon),
        ]
          .join(' ')
          .toLowerCase()
        return haystack.includes(query)
      })
    }

    return list
  }, [couponSearch, couponStatusFilters, couponList])

  const selectCoupon = useCallback(
    (couponId: string) => {
      setSelectedCouponId((current) =>
        current === couponId ? current : couponId,
      )

      const currentParam = searchParams.get('coupon')
      if (couponId ? currentParam === couponId : !currentParam) {
        return
      }

      const params = new URLSearchParams(searchParams.toString())
      if (couponId) {
        params.set('coupon', couponId)
      } else {
        params.delete('coupon')
      }
      const query = params.toString()
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      })
    },
    [pathname, router, searchParams, setSelectedCouponId],
  )

  useEffect(() => {
    if (filteredCoupons.length === 0) return

    const selectedIsVisible = filteredCoupons.some(
      (coupon) => coupon.id === selectedCouponId,
    )
    if (selectedCouponId && selectedIsVisible) return

    const nextCouponId = filteredCoupons[0]?.id ?? ''
    if (nextCouponId === selectedCouponId) return

    selectCoupon(nextCouponId)
  }, [filteredCoupons, selectCoupon, selectedCouponId])

  const toggleCouponStatusFilter = (status: string) => {
    setCouponStatusFilters((current) =>
      current.includes(status)
        ? current.filter((value) => value !== status)
        : [...current, status],
    )
  }

  if (couponsPending) {
    return <ContentSkeleton variant='list' count={4} />
  }

  if (couponsFailure) {
    return (
      <ErrorState
        title="Couldn't load Coupons."
        error={couponsFailure.error}
        onRetry={couponsFailure.retry}
        isRetrying={couponsFailure.isRetrying}
      />
    )
  }

  return (
    <div className='flex flex-col gap-6'>
      {couponList.length === 0 ? (
        <EmptyState
          icon={TicketPercent}
          title='No Coupons yet.'
          description='Create a reusable discount to attach Promotion Codes or use in a Campaign Window.'
          action={
            <Button
              type='button'
              variant='primary'
              onClick={() => setCreateCouponOpen(true)}
            >
              <PlusSquare className='size-4' />
              Create Coupon
            </Button>
          }
        />
      ) : (
        <CouponLibraryTopRail
          coupons={filteredCoupons}
          selectedCouponId={selectedCouponId}
          onSelect={selectCoupon}
          onCreateCoupon={() => setCreateCouponOpen(true)}
          searchQuery={couponSearch}
          onSearchQueryChange={setCouponSearch}
          statusFilters={couponStatusFilters}
          onToggleStatusFilter={toggleCouponStatusFilter}
        />
      )}

      {selectedCoupon ? (
        <CouponSelectedDetail
          coupon={selectedCoupon}
          couponId={selectedCouponId}
          codeStats={codeStats}
          promotionCodes={promotionCodes}
          promotionCodesPending={promotionCodesPending}
          promotionCodesFailure={promotionCodesFailure}
          createPromoOpen={createPromoOpen}
          onCreatePromoOpenChange={setCreatePromoOpen}
        />
      ) : null}

      <CreateLibraryCouponDialog
        open={createCouponOpen}
        onOpenChange={setCreateCouponOpen}
      />
    </div>
  )
}
