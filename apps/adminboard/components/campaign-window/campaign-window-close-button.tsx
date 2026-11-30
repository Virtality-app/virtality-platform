'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Button } from '@/components/ui/button'
import { notify } from '@/lib/notify'
import { useCloseCampaignWindow } from '@virtality/react-query'
import { useState } from 'react'

/** Ends the Campaign Window now, after a confirmation. */
export function CampaignWindowCloseButton({ disabled }: { disabled: boolean }) {
  const [open, setOpen] = useState(false)
  const { mutateAsync: closeWindow } = useCloseCampaignWindow()

  return (
    <>
      <Button
        type='button'
        variant='outline'
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        Close window
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title='Close the Campaign Window'
        description='New Checkouts stop getting the campaign Coupon straight away. Subscriptions that already have it keep it. You can schedule a new window later.'
        confirmLabel='Close window'
        destructive
        failureMessage='Failed to close Campaign Window'
        onConfirm={async () => {
          await closeWindow(undefined)
          notify.success(
            'Campaign Window closed; new Checkout attaches stopped',
          )
        }}
      />
    </>
  )
}
