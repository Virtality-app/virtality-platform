'use client'

import { FormSelect } from '@/components/ui/form'
import { SelectItem } from '@/components/ui/select'
import { useZodForm } from '@/components/ui/use-zod-form'
import {
  formatBillingMutationSuccessMessage,
  getCancelPaidSubscriptionPreviewPeriodEnd,
} from '@/lib/admin-customer-actions'
import { BILLING_ACTION_DEFAULTS } from '@/lib/billing-action-form'
import { cancelSubscriptionFormSchema } from '@/lib/customer-billing-forms'
import { notify } from '@/lib/notify'
import { useCancelPaidSubscription } from '@virtality/react-query'
import {
  buildCancelPaidSubscriptionPreview,
  type AdminCustomerProfile,
} from '@virtality/shared/utils'
import { useWatch } from 'react-hook-form'
import { BillingActionDialog } from './billing-action-dialog'
import { BillingActionPreview } from './billing-action-preview'

type CustomerProfileCancelSubscriptionDialogProps = {
  profile: AdminCustomerProfile
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CustomerProfileCancelSubscriptionDialog({
  profile,
  open,
  onOpenChange,
}: CustomerProfileCancelSubscriptionDialogProps) {
  const { mutateAsync } = useCancelPaidSubscription()
  const form = useZodForm(cancelSubscriptionFormSchema, {
    defaultValues: { ...BILLING_ACTION_DEFAULTS, mode: 'period_end' },
  })
  const mode = useWatch({ control: form.control, name: 'mode' })
  const preview = buildCancelPaidSubscriptionPreview({
    mode,
    periodEnd: getCancelPaidSubscriptionPreviewPeriodEnd(profile),
  })

  return (
    <BillingActionDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Cancel paid subscription'
      description='Cancel now, or schedule the cancellation for the end of the current period.'
      form={form}
      onSubmit={async ({ reason, mode }) => {
        try {
          const result = await mutateAsync({
            userId: profile.userId,
            reason,
            mode,
          })
          notify.success(formatBillingMutationSuccessMessage(result))
          onOpenChange(false)
        } catch (error) {
          notify.error('Failed to cancel subscription', error)
        }
      }}
      confirmText='I confirm the cancellation timing and consequences described above.'
      submitLabel='Confirm cancellation'
      pendingLabel='Canceling…'
      destructive
    >
      <FormSelect
        control={form.control}
        name='mode'
        label='Cancellation timing'
        required
      >
        <SelectItem value='period_end'>At period end</SelectItem>
        <SelectItem value='immediate'>Immediately</SelectItem>
      </FormSelect>
      <BillingActionPreview
        message={preview.confirmationMessage}
        detail={preview.prorationSummary}
      />
    </BillingActionDialog>
  )
}
