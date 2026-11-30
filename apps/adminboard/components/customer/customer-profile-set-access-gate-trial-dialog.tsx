'use client'

import { FormInput, FormSelect } from '@/components/ui/form'
import { SelectItem } from '@/components/ui/select'
import { useZodForm } from '@/components/ui/use-zod-form'
import { formatSetAccessGateTrialSuccessMessage } from '@/lib/access-gate-actions'
import { BILLING_ACTION_DEFAULTS } from '@/lib/billing-action-form'
import { setAccessGateTrialFormSchema } from '@/lib/customer-billing-forms'
import {
  EXTENSION_DIRECTION_LABELS,
  EXTENSION_DIRECTIONS,
  EXTENSION_DURATION_UNIT_LABELS,
  EXTENSION_DURATION_UNITS,
} from '@/lib/entitlement-extension'
import { notify } from '@/lib/notify'
import { useSetAccessGateTrial } from '@virtality/react-query'
import {
  isAccessGateOpenStatus,
  type AdminCustomerProfile,
} from '@virtality/shared/utils'
import { BillingActionDialog } from './billing-action-dialog'

type CustomerProfileSetAccessGateTrialDialogProps = {
  userId: string
  profile: AdminCustomerProfile
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CustomerProfileSetAccessGateTrialDialog({
  userId,
  profile,
  open,
  onOpenChange,
}: CustomerProfileSetAccessGateTrialDialogProps) {
  const { mutateAsync } = useSetAccessGateTrial()
  const form = useZodForm(setAccessGateTrialFormSchema, {
    defaultValues: {
      ...BILLING_ACTION_DEFAULTS,
      direction: 'extend',
      amount: '14',
      unit: 'days',
    },
  })
  const openGate =
    profile.accessGrant && isAccessGateOpenStatus(profile.accessGrant.status)
      ? profile.accessGrant
      : null
  const canReduce = openGate?.trialEnd != null
  const title = canReduce ? 'Extend trial access' : 'Issue trial access'

  return (
    <BillingActionDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description='Sets or adjusts the Access Gate trial clock directly in the database. No Stripe call is made.'
      form={form}
      onSubmit={async ({ reason, amount, unit, direction }) => {
        try {
          const result = await mutateAsync({
            userId,
            reason,
            amount,
            unit,
            direction: canReduce ? direction : 'extend',
          })
          notify.success(formatSetAccessGateTrialSuccessMessage(result))
          onOpenChange(false)
        } catch (error) {
          notify.error('Failed to update trial access', error)
        }
      }}
      confirmText='I confirm this customer should receive the selected trial access change now.'
      submitLabel={title}
      pendingLabel='Saving…'
    >
      {canReduce ? (
        <FormSelect
          control={form.control}
          name='direction'
          label='Direction'
          required
        >
          {EXTENSION_DIRECTIONS.map((option) => (
            <SelectItem key={option} value={option}>
              {EXTENSION_DIRECTION_LABELS[option]}
            </SelectItem>
          ))}
        </FormSelect>
      ) : null}
      <div className='grid gap-4 sm:grid-cols-2'>
        <FormInput
          control={form.control}
          name='amount'
          label='Duration'
          inputMode='numeric'
          required
        />
        <FormSelect control={form.control} name='unit' label='Unit' required>
          {EXTENSION_DURATION_UNITS.map((durationUnit) => (
            <SelectItem key={durationUnit} value={durationUnit}>
              {EXTENSION_DURATION_UNIT_LABELS[durationUnit]}
            </SelectItem>
          ))}
        </FormSelect>
      </div>
    </BillingActionDialog>
  )
}
