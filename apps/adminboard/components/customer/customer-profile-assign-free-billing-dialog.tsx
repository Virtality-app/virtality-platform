'use client'

import { useZodForm } from '@/components/ui/use-zod-form'
import { formatBillingMutationSuccessMessage } from '@/lib/admin-customer-actions'
import {
  BILLING_ACTION_DEFAULTS,
  billingActionFormSchema,
} from '@/lib/billing-action-form'
import { notify } from '@/lib/notify'
import { useAssignFreeAfterCancellation } from '@virtality/react-query'
import { buildAssignFreeAfterCancellationPreview } from '@virtality/shared/utils'
import { BillingActionDialog } from './billing-action-dialog'
import { BillingActionPreview } from './billing-action-preview'

const ASSIGN_FREE_AFTER_CANCELLATION_PREVIEW =
  buildAssignFreeAfterCancellationPreview()

type CustomerProfileAssignFreeBillingDialogProps = {
  userId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CustomerProfileAssignFreeBillingDialog({
  userId,
  open,
  onOpenChange,
}: CustomerProfileAssignFreeBillingDialogProps) {
  const { mutateAsync } = useAssignFreeAfterCancellation()
  const form = useZodForm(billingActionFormSchema, {
    defaultValues: BILLING_ACTION_DEFAULTS,
  })

  return (
    <BillingActionDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Assign Free after cancellation'
      description='Move the customer to permanent Free without granting another trial. Live paid subscriptions are canceled immediately first.'
      form={form}
      onSubmit={async ({ reason }) => {
        try {
          const result = await mutateAsync({ userId, reason })
          notify.success(formatBillingMutationSuccessMessage(result))
          onOpenChange(false)
        } catch (error) {
          notify.error('Failed to assign Free after cancellation', error)
        }
      }}
      confirmText='I confirm this customer should receive permanent Free without a trial period.'
      submitLabel='Assign Free'
      pendingLabel='Assigning…'
      destructive
    >
      <BillingActionPreview
        message={ASSIGN_FREE_AFTER_CANCELLATION_PREVIEW.confirmationMessage}
      />
    </BillingActionDialog>
  )
}
