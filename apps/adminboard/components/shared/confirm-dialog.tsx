'use client'

import { useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  ConfirmDialogTarget,
  type ConfirmTarget,
} from '@/components/shared/confirm-dialog-target'
import { notify } from '@/lib/notify'
import { Spinner } from '@virtality/ui/components/spinner'

type ConfirmDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The action as a question or command: "Delete audience". */
  title: string
  /** What will change, and for whom. */
  description: ReactNode
  /** The thing the action acts on. */
  target?: ConfirmTarget
  /** The button that commits, named for the action: "Delete audience". */
  confirmLabel: string
  /** Red confirm button, for removals that can be put back. */
  destructive?: boolean
  /** Red confirm button and a "can't be undone" line. */
  irreversible?: boolean
  /** Runs the action. The dialog closes when it resolves. */
  onConfirm: () => Promise<unknown> | void
  /** Toast title when `onConfirm` rejects: "Failed to delete audience". */
  failureMessage: string
  /** Extra choices or notes between the description and the buttons. */
  children?: ReactNode
  /** Keeps the confirm button off until extra choices are valid. */
  confirmDisabled?: boolean
}

/**
 * The one confirmation step for destructive and irreversible actions. It says
 * what will change, names the thing, and reports a failure as a toast.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  target,
  confirmLabel,
  destructive = false,
  irreversible = false,
  onConfirm,
  failureMessage,
  children,
  confirmDisabled = false,
}: ConfirmDialogProps) {
  const [pending, setPending] = useState(false)

  const handleConfirm = async () => {
    setPending(true)
    try {
      await onConfirm()
      onOpenChange(false)
    } catch (error) {
      notify.error(failureMessage, error)
    } finally {
      setPending(false)
    }
  }

  const handleOpenChange = (next: boolean) => {
    if (!pending) onOpenChange(next)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {target ? <ConfirmDialogTarget {...target} /> : null}
        {children}
        {irreversible ? (
          <p className='text-destructive text-sm font-medium'>
            This can&apos;t be undone.
          </p>
        ) : null}

        <DialogFooter>
          <Button
            type='button'
            variant='outline'
            onClick={() => handleOpenChange(false)}
            disabled={pending}
          >
            Cancel
          </Button>
          <Button
            type='button'
            variant={destructive || irreversible ? 'destructive' : 'primary'}
            onClick={handleConfirm}
            disabled={pending || confirmDisabled}
            aria-busy={pending || undefined}
          >
            {pending ? <Spinner aria-hidden='true' /> : null}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
