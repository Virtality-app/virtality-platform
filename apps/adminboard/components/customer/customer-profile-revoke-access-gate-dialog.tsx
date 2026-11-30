'use client'

import { useZodForm } from '@/components/ui/use-zod-form'
import { formatRevokeAccessGateSuccessMessage } from '@/lib/access-gate-actions'
import {
  BILLING_ACTION_DEFAULTS,
  billingActionFormSchema,
} from '@/lib/billing-action-form'
import { notify } from '@/lib/notify'
import { useRevokeAccessGate } from '@virtality/react-query'
import { BillingActionDialog } from './billing-action-dialog'

type CustomerProfileRevokeAccessGateDialogProps = {
  userId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CustomerProfileRevokeAccessGateDialog({
  userId,
  open,
  onOpenChange,
}: CustomerProfileRevokeAccessGateDialogProps) {
  const { mutateAsync } = useRevokeAccessGate()
  const form = useZodForm(billingActionFormSchema, {
    defaultValues: BILLING_ACTION_DEFAULTS,
  })

  return (
    <BillingActionDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Revoke Access Gate'
      description="Closes the customer's open Access Gate. This can't be undone for that row."
      form={form}
      onSubmit={async ({ reason }) => {
        try {
          const result = await mutateAsync({ userId, reason })
          notify.success(formatRevokeAccessGateSuccessMessage(result))
          onOpenChange(false)
        } catch (error) {
          notify.error('Failed to revoke Access Gate', error)
        }
      }}
      confirmText="I confirm this customer's open Access Gate should be revoked."
      submitLabel='Revoke gate'
      pendingLabel='Revoking…'
      destructive
    />
  )
}
