'use client'

import type { ProvisionedDeviceListItem } from '@virtality/react-query'
import { useState } from 'react'
import type { ProvisionedDeviceConfirmAction } from '@/lib/provisioned-device-confirm-copy'
import { ProvisionedDeviceConfirmDialog } from './provisioned-device-confirm-dialog'
import {
  ArrowRightLeft,
  Ellipsis,
  Link2Off,
  PackageOpen,
  Radio,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useDropdownMenu } from '@/hooks/use-dropdown-menu-action'

type ProvisionedDeviceActionsProps = {
  device: ProvisionedDeviceListItem
  onPair: (device: ProvisionedDeviceListItem) => void
  onMove: (device: ProvisionedDeviceListItem) => void
  /**
   * The list sits inside the headsets dialog, where Pair and Move only
   * change the step. The menu is then modal, so it nests under the dialog's
   * focus trap; a non-modal one loses focus to the trap and closes at once.
   * On a page, Pair and Move open a dialog, so ADR 0002 applies: non-modal,
   * and the menu closes before the dialog opens.
   */
  inDialog?: boolean
}

/** Staff actions on a Device with no owner. A delivered Device has none. */
export function ProvisionedDeviceActions({
  device,
  onPair,
  onMove,
  inDialog = false,
}: ProvisionedDeviceActionsProps) {
  const { open, setOpen, runAfterClose } = useDropdownMenu()
  const openStep = (action: () => void) =>
    inDialog ? action() : runAfterClose(action)
  const [confirming, setConfirming] =
    useState<ProvisionedDeviceConfirmAction | null>(null)

  if (device.owned) return null

  const confirm = (action: ProvisionedDeviceConfirmAction) =>
    openStep(() => setConfirming(action))

  return (
    <>
      <DropdownMenu open={open} onOpenChange={setOpen} modal={inDialog}>
        <DropdownMenuTrigger asChild>
          <Button
            size='icon'
            variant='ghost'
            className='size-6'
            aria-label={`Actions for ${device.name}`}
          >
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {device.paired ? (
            <DropdownMenuItem onSelect={() => confirm('unpair')}>
              <Link2Off />
              Unpair
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={() => openStep(() => onPair(device))}>
              <Radio />
              Pair headset
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => openStep(() => onMove(device))}>
            <ArrowRightLeft />
            Move to code
          </DropdownMenuItem>
          {device.accessCodeId != null ? (
            <DropdownMenuItem onSelect={() => confirm('detach')}>
              <PackageOpen />
              Detach to inventory
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem
            variant='destructive'
            onSelect={() => confirm('remove')}
          >
            <Trash2 />
            Remove
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ProvisionedDeviceConfirmDialog
        device={device}
        action={confirming}
        onClose={() => setConfirming(null)}
      />
    </>
  )
}
