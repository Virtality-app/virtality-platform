'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { notify } from '@/lib/notify'
import { useDeleteTrialRedeemCode } from '@virtality/react-query'
import type { TrialRedeemCodeListItem } from '@virtality/shared/utils'

type DeleteTrialRedeemCodeDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  trialRedeemCode: TrialRedeemCodeListItem
}

export function DeleteTrialRedeemCodeDialog({
  open,
  onOpenChange,
  trialRedeemCode,
}: DeleteTrialRedeemCodeDialogProps) {
  const { mutateAsync: deleteCode } = useDeleteTrialRedeemCode()

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Delete Access Code'
      description='The code stops working. Anyone who has it can no longer redeem it.'
      target={{ name: trialRedeemCode.code, mono: true }}
      confirmLabel='Delete Access Code'
      irreversible
      failureMessage='Failed to delete Access Code'
      onConfirm={async () => {
        await deleteCode({ id: trialRedeemCode.id })
        notify.success(`Access Code ${trialRedeemCode.code} deleted`)
      }}
    />
  )
}
