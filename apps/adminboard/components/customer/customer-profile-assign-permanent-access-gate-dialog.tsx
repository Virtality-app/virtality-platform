'use client'

import { useZodForm } from '@/components/ui/use-zod-form'
import { formatAssignPermanentAccessGateSuccessMessage } from '@/lib/access-gate-actions'
import { TESTER_RECIPIENT_DIALOG_NOTE } from '@/lib/admin-customer-actions'
import {
  BILLING_ACTION_DEFAULTS,
  billingActionFormSchema,
} from '@/lib/billing-action-form'
import { notify } from '@/lib/notify'
import { useAssignPermanentAccessGate } from '@virtality/react-query'
import { BillingActionDialog } from './billing-action-dialog'

type CustomerProfileAssignPermanentAccessGateDialogProps = {
  userId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  testerRecipient: boolean
}

export function CustomerProfileAssignPermanentAccessGateDialog({
  userId,
  open,
  onOpenChange,
  testerRecipient,
}: CustomerProfileAssignPermanentAccessGateDialogProps) {
  const { mutateAsync } = useAssignPermanentAccessGate()
  const form = useZodForm(billingActionFormSchema, {
    defaultValues: BILLING_ACTION_DEFAULTS,
  })

  return (
    <BillingActionDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Assign permanent Access Gate'
      description={
        <>
          Sets or creates a permanent Access Gate row with no trial clock. This
          is bookkeeping only and does not unlock VR program launch.
          {testerRecipient ? TESTER_RECIPIENT_DIALOG_NOTE : null}
        </>
      }
      form={form}
      onSubmit={async ({ reason }) => {
        try {
          const result = await mutateAsync({ userId, reason })
          notify.success(formatAssignPermanentAccessGateSuccessMessage(result))
          onOpenChange(false)
        } catch (error) {
          notify.error('Failed to assign permanent Access Gate', error)
        }
      }}
      confirmText='I confirm this customer should receive a permanent Access Gate and understand this does not grant VR access.'
      submitLabel='Assign permanent gate'
      pendingLabel='Assigning…'
    />
  )
}
