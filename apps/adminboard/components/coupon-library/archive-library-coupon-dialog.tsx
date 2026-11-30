'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { notify } from '@/lib/notify'
import { useArchiveLibraryCoupon } from '@virtality/react-query'
import type { CouponLibraryRecord } from '@virtality/shared/utils'

type ArchiveLibraryCouponDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  coupon: CouponLibraryRecord
}

export function ArchiveLibraryCouponDialog({
  open,
  onOpenChange,
  coupon,
}: ArchiveLibraryCouponDialogProps) {
  const { mutateAsync: archiveCoupon } = useArchiveLibraryCoupon()
  const name = coupon.name ?? coupon.id

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Archive Coupon'
      description='Its Promotion Codes stop redeeming in the Console, and it drops out of the Promotion Code and Campaign Window pickers. Existing Subscription Discounts keep running.'
      target={{ name, detail: coupon.id }}
      confirmLabel='Archive Coupon'
      irreversible
      failureMessage='Failed to archive Coupon'
      onConfirm={async () => {
        await archiveCoupon({ id: coupon.id })
        notify.success(`Coupon ${name} archived`)
      }}
    />
  )
}
