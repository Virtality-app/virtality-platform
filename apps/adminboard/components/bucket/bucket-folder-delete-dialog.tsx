'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import {
  useBucketFolderPreview,
  useDeleteBucketFolder,
} from '@virtality/react-query'
import { type BucketFolderRow } from '@virtality/shared/utils'
import { BucketFolderObjectCount } from './bucket-folder-object-count'
import { BucketFolderReferencedObjectsWarning } from './bucket-folder-referenced-objects-warning'
import { notifyBucketFolderOutcome } from './notify-bucket-folder-outcome'

type BucketFolderDeleteDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  folder: BucketFolderRow | null
  onDeleted?: () => void
}

export function BucketFolderDeleteDialog({
  open,
  onOpenChange,
  folder,
  onDeleted,
}: BucketFolderDeleteDialogProps) {
  const previewQuery = useBucketFolderPreview(
    open && folder ? folder.prefix : null,
  )
  const { mutateAsync: deleteFolder } = useDeleteBucketFolder()
  const objectCount = previewQuery.data?.objectCount ?? 0

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Delete folder'
      description='Deletes every Bucket Object under this folder from storage. Their CDN URLs stop working.'
      target={folder ? { name: folder.name, detail: folder.prefix } : undefined}
      confirmLabel='Delete permanently'
      irreversible
      confirmDisabled={!folder || previewQuery.isLoading}
      failureMessage='Failed to delete folder'
      onConfirm={async () => {
        if (!folder) return
        const outcome = await deleteFolder({ sourcePrefix: folder.prefix })
        notifyBucketFolderOutcome('Deleted', outcome)
        onDeleted?.()
      }}
    >
      <BucketFolderObjectCount
        isLoading={previewQuery.isLoading}
        count={objectCount}
        verb='deleted'
      />
      <BucketFolderReferencedObjectsWarning
        referencedObjects={previewQuery.data?.referencedObjects ?? []}
        operation='delete'
      />
    </ConfirmDialog>
  )
}
