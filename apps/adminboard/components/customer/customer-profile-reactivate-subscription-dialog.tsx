'use client'

import { useZodForm } from '@/components/ui/use-zod-form'
import {
  formatBillingMutationSuccessMessage,
  getReactivatePaidSubscriptionPreviewPeriodEnd,
} from '@/lib/admin-customer-actions'
import {
  BILLING_ACTION_DEFAULTS,
  billingActionFormSchema,
} from '@/lib/billing-action-form'
import { notify } from '@/lib/notify'
import { useReactivatePaidSubscription } from '@virtality/react-query'
import {
  buildReactivatePaidSubscriptionPreview,
  type AdminCustomerProfile,
} from '@virtality/shared/utils'
import { BillingActionDialog } from './billing-action-dialog'
import { BillingActionPreview } from './billing-action-preview'

type CustomerProfileReactivateSubscriptionDialogProps = {
  profile: AdminCustomerProfile
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CustomerProfileReactivateSubscriptionDialog({
  profile,
  open,
  onOpenChange,
}: CustomerProfileReactivateSubscriptionDialogProps) {
  const { mutateAsync } = useReactivatePaidSubscription()
  const form = useZodForm(billingActionFormSchema, {
    defaultValues: BILLING_ACTION_DEFAULTS,
  })
  const preview = buildReactivatePaidSubscriptionPreview(
    getReactivatePaidSubscriptionPreviewPeriodEnd(profile),
  )

  return (
    <BillingActionDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Reactivate subscription'
      description='Remove a scheduled cancellation so the paid subscription renews at period end.'
      form={form}
      onSubmit={async ({ reason }) => {
        try {
          const result = await mutateAsync({ userId: profile.userId, reason })
          notify.success(formatBillingMutationSuccessMessage(result))
          onOpenChange(false)
        } catch (error) {
          notify.error('Failed to reactivate subscription', error)
        }
      }}
      confirmText='I confirm this subscription should continue renewing.'
      submitLabel='Reactivate'
      pendingLabel='Reactivating…'
    >
      <BillingActionPreview message={preview.confirmationMessage} />
    </BillingActionDialog>
  )
}
