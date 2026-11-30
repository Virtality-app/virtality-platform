'use client'

import { useZodForm } from '@/components/ui/use-zod-form'
import {
  formatBillingMutationSuccessMessage,
  getCancelCyclePlanChangePreviewPeriodEnd,
} from '@/lib/admin-customer-actions'
import {
  BILLING_ACTION_DEFAULTS,
  billingActionFormSchema,
} from '@/lib/billing-action-form'
import { notify } from '@/lib/notify'
import { useCancelCyclePlanChange } from '@virtality/react-query'
import {
  buildCancelCyclePlanChangePreview,
  type AdminCustomerProfile,
} from '@virtality/shared/utils'
import { BillingActionDialog } from './billing-action-dialog'
import { BillingActionPreview } from './billing-action-preview'

type CustomerProfileCancelCyclePlanChangeDialogProps = {
  profile: AdminCustomerProfile
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CustomerProfileCancelCyclePlanChangeDialog({
  profile,
  open,
  onOpenChange,
}: CustomerProfileCancelCyclePlanChangeDialogProps) {
  const { mutateAsync } = useCancelCyclePlanChange()
  const form = useZodForm(billingActionFormSchema, {
    defaultValues: BILLING_ACTION_DEFAULTS,
  })
  const preview = buildCancelCyclePlanChangePreview(
    getCancelCyclePlanChangePreviewPeriodEnd(profile),
  )

  return (
    <BillingActionDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Cancel Cycle plan change'
      description='Release the queued Default interval switch. The customer stays on the current plan for the rest of this billing cycle.'
      form={form}
      onSubmit={async ({ reason }) => {
        try {
          const result = await mutateAsync({ userId: profile.userId, reason })
          notify.success(formatBillingMutationSuccessMessage(result))
          onOpenChange(false)
        } catch (error) {
          notify.error('Failed to cancel Cycle plan change', error)
        }
      }}
      confirmText='I confirm this queued Cycle plan change should be canceled.'
      submitLabel='Cancel Cycle plan change'
      pendingLabel='Canceling…'
      cancelLabel='Keep schedule'
    >
      <BillingActionPreview message={preview.confirmationMessage} />
    </BillingActionDialog>
  )
}
