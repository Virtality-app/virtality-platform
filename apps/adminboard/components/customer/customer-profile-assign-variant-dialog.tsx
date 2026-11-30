'use client'

import { FormSelect } from '@/components/ui/form'
import { SelectItem } from '@/components/ui/select'
import { useZodForm } from '@/components/ui/use-zod-form'
import { BILLING_ACTION_DEFAULTS } from '@/lib/billing-action-form'
import { assignPlanVariantFormSchema } from '@/lib/customer-billing-forms'
import { notify } from '@/lib/notify'
import {
  useAssignablePlanVariants,
  useAssignPlanVariant,
} from '@virtality/react-query'
import { useEffect } from 'react'
import { BillingActionDialog } from './billing-action-dialog'

type CustomerProfileAssignVariantDialogProps = {
  userId: string
  currentVariant: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CustomerProfileAssignVariantDialog({
  userId,
  currentVariant,
  open,
  onOpenChange,
}: CustomerProfileAssignVariantDialogProps) {
  const { mutateAsync } = useAssignPlanVariant()
  const variantsQuery = useAssignablePlanVariants(open)
  const variants = variantsQuery.data?.variants ?? []
  const form = useZodForm(assignPlanVariantFormSchema, {
    defaultValues: { ...BILLING_ACTION_DEFAULTS, variantName: currentVariant },
  })

  useEffect(() => {
    if (open) {
      form.reset({ ...BILLING_ACTION_DEFAULTS, variantName: currentVariant })
    }
  }, [open, currentVariant, form])

  return (
    <BillingActionDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Assign Plan variant'
      description='Pick the Price pair this clinician is charged on Checkout and cycle plan changes.'
      form={form}
      onSubmit={async ({ reason, variantName }) => {
        try {
          const result = await mutateAsync({ userId, reason, variantName })
          notify.success(
            `Assigned Plan variant set to ${result.assignedDefaultVariant}.`,
          )
          onOpenChange(false)
        } catch (error) {
          notify.error('Failed to assign Plan variant', error)
        }
      }}
      confirmText='I confirm this Assigned Variant should apply to future Default charges for this customer.'
      submitLabel='Assign variant'
      pendingLabel='Assigning…'
      submitDisabled={variantsQuery.isPending}
    >
      <div className='space-y-2'>
        <FormSelect
          control={form.control}
          name='variantName'
          label='Variant'
          placeholder='Select a variant'
          disabled={variantsQuery.isPending}
          required
        >
          {variants.map((variant) => (
            <SelectItem key={variant.name} value={variant.name}>
              <span className='flex flex-col items-start gap-0.5'>
                <span>{variant.label}</span>
                <span className='text-muted-foreground text-xs'>
                  {variant.secondaryLabel}
                </span>
              </span>
            </SelectItem>
          ))}
        </FormSelect>
        {variantsQuery.isError ? (
          <p className='text-destructive text-sm'>
            Failed to load assignable variants.
          </p>
        ) : null}
        {variantsQuery.data && !variantsQuery.data.basicPresent ? (
          <p className='text-muted-foreground text-sm'>
            Catalog is missing the basic pair. Sandbox or Stripe catalog may be
            incomplete.
          </p>
        ) : null}
      </div>
    </BillingActionDialog>
  )
}
