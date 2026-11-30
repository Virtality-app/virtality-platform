'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { notify } from '@/lib/notify'
import {
  provisionedDeviceConfirmCopy,
  type ProvisionedDeviceConfirmAction,
} from '@/lib/provisioned-device-confirm-copy'
import type { ProvisionedDeviceListItem } from '@virtality/react-query'
import {
  useDetachProvisionedDevice,
  useRemoveProvisionedDevice,
  useUnpairProvisionedDevice,
} from '@virtality/react-query'

type ProvisionedDeviceConfirmDialogProps = {
  device: ProvisionedDeviceListItem
  /** The action waiting for confirmation, or null when closed. */
  action: ProvisionedDeviceConfirmAction | null
  onClose: () => void
}

/** The confirmation step for Unpair, Detach and Remove on one headset. */
export function ProvisionedDeviceConfirmDialog({
  device,
  action,
  onClose,
}: ProvisionedDeviceConfirmDialogProps) {
  const { mutateAsync: unpair } = useUnpairProvisionedDevice()
  const { mutateAsync: detach } = useDetachProvisionedDevice()
  const { mutateAsync: remove } = useRemoveProvisionedDevice()
  const copy = provisionedDeviceConfirmCopy(
    action ?? 'unpair',
    device.accessCode ?? null,
  )
  const run = { unpair, detach, remove }

  return (
    <ConfirmDialog
      open={action !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={copy.title}
      description={copy.description}
      target={{ name: device.name, detail: device.deviceId ?? undefined }}
      confirmLabel={copy.confirmLabel}
      destructive
      irreversible={copy.irreversible}
      failureMessage={copy.failure}
      onConfirm={async () => {
        if (!action) return
        await run[action]({ deviceRecordId: device.id })
        notify.success(`${copy.success}: ${device.name}`)
      }}
    />
  )
}
