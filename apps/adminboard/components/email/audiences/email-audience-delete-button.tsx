'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Button } from '@/components/ui/button'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'

type EmailAudienceDeleteButtonProps = {
  audienceName: string
  /** False while drafts still use the audience. */
  canDelete: boolean
  onDelete: () => Promise<void>
}

export function EmailAudienceDeleteButton({
  audienceName,
  canDelete,
  onDelete,
}: EmailAudienceDeleteButtonProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button
        type='button'
        variant='outline'
        onClick={() => setOpen(true)}
        disabled={!canDelete}
        title={
          canDelete ? undefined : 'Detach from active drafts before deleting'
        }
      >
        <Trash2 className='mr-2 size-4' />
        Delete
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title='Delete audience'
        description='Removes the audience rule and its pins. Emails already sent are not affected.'
        target={{ name: audienceName }}
        confirmLabel='Delete audience'
        irreversible
        failureMessage='Failed to delete audience'
        onConfirm={onDelete}
      />
    </>
  )
}
