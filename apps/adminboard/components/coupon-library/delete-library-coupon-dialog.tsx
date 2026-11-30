'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { COUPON_LIBRARY_DELETE_COPY } from '@/lib/coupon-library-display'
import { notify } from '@/lib/notify'
import { useDeleteLibraryCoupon } from '@virtality/react-query'
import type { CouponLibraryRecord } from '@virtality/shared/utils'

type DeleteLibraryCouponDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  coupon: CouponLibraryRecord
}

export function DeleteLibraryCouponDialog({
  open,
  onOpenChange,
  coupon,
}: DeleteLibraryCouponDialogProps) {
  const { mutateAsync: deleteLibraryCoupon } = useDeleteLibraryCoupon()
  const name = coupon.name ?? coupon.id

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Delete Coupon'
      description={COUPON_LIBRARY_DELETE_COPY}
      target={{ name, detail: coupon.id }}
      confirmLabel='Delete Coupon'
      irreversible
      failureMessage='Failed to delete Coupon'
      onConfirm={async () => {
        await deleteLibraryCoupon({ id: coupon.id })
        notify.success(`Coupon ${name} deleted`)
      }}
    />
  )
}
