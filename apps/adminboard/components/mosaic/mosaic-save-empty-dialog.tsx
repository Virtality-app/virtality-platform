'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Checkbox } from '@/components/ui/checkbox'
import { MOSAIC_EMPTY_SAVE_WARNING } from '@virtality/shared/types'
import { useEffect, useState } from 'react'

type MosaicSaveEmptyDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Saves the empty board. Rejects when the save fails. */
  onConfirm: () => Promise<unknown>
  failureMessage: string
}

export function MosaicSaveEmptyDialog({
  open,
  onOpenChange,
  onConfirm,
  failureMessage,
}: MosaicSaveEmptyDialogProps) {
  const [acknowledged, setAcknowledged] = useState(false)

  useEffect(() => {
    if (!open) {
      setAcknowledged(false)
    }
  }, [open])

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Hide the live mosaic?'
      description={MOSAIC_EMPTY_SAVE_WARNING}
      confirmLabel='Save empty board'
      destructive
      confirmDisabled={!acknowledged}
      failureMessage={failureMessage}
      onConfirm={onConfirm}
    >
      <label className='flex items-start gap-3 text-sm'>
        <Checkbox
          checked={acknowledged}
          onCheckedChange={(checked) => setAcknowledged(checked === true)}
          aria-label='Acknowledge hiding the live mosaic section'
        />
        <span>
          I understand saving an empty board hides the landing mosaic for all
          visitors.
        </span>
      </label>
    </ConfirmDialog>
  )
}
