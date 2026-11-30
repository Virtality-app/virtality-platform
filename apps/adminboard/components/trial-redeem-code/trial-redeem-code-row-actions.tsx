'use client'

import { DeleteTrialRedeemCodeDialog } from '@/components/trial-redeem-code/delete-trial-redeem-code-dialog'
import { SendTrialRedeemCodeEmailDialog } from '@/components/trial-redeem-code/send-trial-redeem-code-email-dialog'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useDropdownMenu } from '@/hooks/use-dropdown-menu-action'
import { notify } from '@/lib/notify'
import type { TrialRedeemCodeListItem } from '@virtality/shared/utils'
import { Copy, Ellipsis, Mail, Trash2 } from 'lucide-react'
import { useState } from 'react'

export function TrialRedeemCodeRowActions({
  trialRedeemCode,
}: {
  trialRedeemCode: TrialRedeemCodeListItem
}) {
  const { open, setOpen, runAfterClose } = useDropdownMenu()
  const [sendOpen, setSendOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const canSend = trialRedeemCode.displayStatus === 'unused'

  const copyCode = () => {
    void navigator.clipboard.writeText(trialRedeemCode.code)
    notify.success('Code copied')
  }

  return (
    <>
      <DropdownMenu open={open} onOpenChange={setOpen} modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            size='icon'
            variant='ghost'
            className='size-6'
            aria-label={`Actions for ${trialRedeemCode.code}`}
          >
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent id='actions'>
          <DropdownMenuItem onSelect={copyCode}>
            <Copy />
            Copy Code
          </DropdownMenuItem>
          {canSend ? (
            <DropdownMenuItem
              onSelect={() => runAfterClose(() => setSendOpen(true))}
            >
              <Mail />
              Send Email
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem
            variant='destructive'
            onSelect={() => runAfterClose(() => setDeleteOpen(true))}
          >
            <Trash2 />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <SendTrialRedeemCodeEmailDialog
        open={sendOpen}
        onOpenChange={setSendOpen}
        trialRedeemCode={trialRedeemCode}
      />
      <DeleteTrialRedeemCodeDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        trialRedeemCode={trialRedeemCode}
      />
    </>
  )
}
