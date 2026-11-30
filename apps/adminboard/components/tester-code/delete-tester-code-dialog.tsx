'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { notify } from '@/lib/notify'
import type { TesterCode } from '@virtality/db'
import { useDeleteTesterCode } from '@virtality/react-query'

type DeleteTesterCodeDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  testerCode: TesterCode
}

export function DeleteTesterCodeDialog({
  open,
  onOpenChange,
  testerCode,
}: DeleteTesterCodeDialogProps) {
  const { mutateAsync: deleteCode } = useDeleteTesterCode()

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Delete Tester Code'
      description='The code stops working. Anyone who has it can no longer sign up as a tester.'
      target={{ name: testerCode.code, mono: true }}
      confirmLabel='Delete Tester Code'
      irreversible
      failureMessage='Failed to delete Tester Code'
      onConfirm={async () => {
        await deleteCode({ id: testerCode.id })
        notify.success(`Tester Code ${testerCode.code} deleted`)
      }}
    />
  )
}
