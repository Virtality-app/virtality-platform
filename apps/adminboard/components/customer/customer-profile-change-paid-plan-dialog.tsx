'use client'

import { FormSelect } from '@/components/ui/form'
import { SelectItem } from '@/components/ui/select'
import { useZodForm } from '@/components/ui/use-zod-form'
import { formatBillingMutationSuccessMessage } from '@/lib/admin-customer-actions'
import { BILLING_ACTION_DEFAULTS } from '@/lib/billing-action-form'
import { changePaidPlanFormSchema } from '@/lib/customer-billing-forms'
import { notify } from '@/lib/notify'
import {
  useChangePaidPlan,
  usePreviewChangePaidPlan,
} from '@virtality/react-query'
import {
  DEFAULT_PLAN_MONTHLY_PRICE_ID,
  SUPPORTED_DEFAULT_PLAN_PRICE_IDS,
  formatDefaultPlanPriceLabel,
} from '@virtality/shared/utils'
import { useWatch } from 'react-hook-form'
import { BillingActionDialog } from './billing-action-dialog'
import { BillingActionPreview } from './billing-action-preview'

type CustomerProfileChangePaidPlanDialogProps = {
  userId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CustomerProfileChangePaidPlanDialog({
  userId,
  open,
  onOpenChange,
}: CustomerProfileChangePaidPlanDialogProps) {
  const { mutateAsync } = useChangePaidPlan()
  const form = useZodForm(changePaidPlanFormSchema, {
    defaultValues: {
      ...BILLING_ACTION_DEFAULTS,
      targetPriceId: DEFAULT_PLAN_MONTHLY_PRICE_ID,
    },
  })
  const targetPriceId = useWatch({
    control: form.control,
    name: 'targetPriceId',
  })
  const preview = usePreviewChangePaidPlan({
    userId,
    targetPriceId,
    enabled: open,
  })

  return (
    <BillingActionDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Change paid plan'
      description="Pick Monthly or Yearly. The server maps it to this customer's Assigned Variant prices. A live paid plan switches at the next billing cycle. A customer with no payment method gets a Checkout link and stays on Free until they buy."
      form={form}
      onSubmit={async ({ reason, targetPriceId }) => {
        try {
          const result = await mutateAsync({ userId, reason, targetPriceId })
          notify.success(formatBillingMutationSuccessMessage(result))
          if (result.checkoutUrl) {
            void navigator.clipboard.writeText(result.checkoutUrl)
            notify.info('Checkout link copied to clipboard.')
          }
          onOpenChange(false)
        } catch (error) {
          notify.error('Failed to change paid plan', error)
        }
      }}
      confirmText='I confirm the effective timing described above.'
      submitLabel='Confirm change'
      pendingLabel='Saving…'
      submitDisabled={preview.isLoading}
    >
      <FormSelect
        control={form.control}
        name='targetPriceId'
        label='Paid Default interval'
        required
      >
        {SUPPORTED_DEFAULT_PLAN_PRICE_IDS.map((priceId) => (
          <SelectItem key={priceId} value={priceId}>
            {formatDefaultPlanPriceLabel(priceId)}
          </SelectItem>
        ))}
      </FormSelect>
      {preview.data ? (
        <BillingActionPreview
          message={preview.data.confirmationMessage}
          detail={preview.data.prorationSummary}
        />
      ) : null}
    </BillingActionDialog>
  )
}
