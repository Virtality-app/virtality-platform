'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { notify } from '@/lib/notify'
import {
  useBucketObjectReferences,
  useDeleteBucketObject,
} from '@virtality/react-query'
import { type BucketObjectRow } from '@virtality/shared/utils'
import { BucketReferencedObjectWarning } from './bucket-referenced-object-warning'

type BucketObjectDeleteDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  object: BucketObjectRow | null
  onDeleted?: () => void
}

export function BucketObjectDeleteDialog({
  open,
  onOpenChange,
  object,
  onDeleted,
}: BucketObjectDeleteDialogProps) {
  const referencesQuery = useBucketObjectReferences(
    open && object ? object.objectKey : null,
  )
  const { mutateAsync: deleteObject } = useDeleteBucketObject()

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Delete Bucket Object'
      description='Removes this file from storage. Its CDN URL stops working.'
      target={
        object ? { name: object.name, detail: object.objectKey } : undefined
      }
      confirmLabel='Delete permanently'
      irreversible
      confirmDisabled={!object}
      failureMessage='Failed to delete Bucket Object'
      onConfirm={async () => {
        if (!object) return
        const outcome = await deleteObject({ objectKey: object.objectKey })
        notify.success(`Deleted ${outcome.objectKey}`)
        onDeleted?.()
      }}
    >
      <BucketReferencedObjectWarning
        references={referencesQuery.data?.references ?? []}
        operation='delete'
      />
    </ConfirmDialog>
  )
}
