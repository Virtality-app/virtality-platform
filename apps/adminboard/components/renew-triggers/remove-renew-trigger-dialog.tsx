'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { notify } from '@/lib/notify'
import { formatRenewTriggerOffsetLabel } from '@/lib/renew-triggers'
import type {
  RenewTriggerChannel,
  RenewTriggerListItem,
} from '@virtality/shared/types'
import { useRemoveRenewTrigger } from '@virtality/react-query'

type RemoveRenewTriggerDialogProps = {
  channel: RenewTriggerChannel
  open: boolean
  onOpenChange: (open: boolean) => void
  trigger: RenewTriggerListItem | null
}

export function RemoveRenewTriggerDialog({
  channel,
  open,
  onOpenChange,
  trigger,
}: RemoveRenewTriggerDialogProps) {
  const { mutateAsync: removeRenewTrigger } = useRemoveRenewTrigger(channel)
  const label = trigger
    ? `${formatRenewTriggerOffsetLabel(trigger.daysBefore)}${trigger.active ? '' : ' (inactive)'}`
    : ''

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Remove renew trigger'
      description='Customers stop getting this reminder. Removing every trigger for a channel silences it; there is no separate switch.'
      target={trigger ? { name: label } : undefined}
      confirmLabel='Remove trigger'
      destructive
      confirmDisabled={!trigger}
      failureMessage='Failed to remove renew trigger'
      onConfirm={async () => {
        if (!trigger) return
        await removeRenewTrigger({ id: trigger.id })
        notify.success(`Removed renew trigger ${label}`)
      }}
    />
  )
}
