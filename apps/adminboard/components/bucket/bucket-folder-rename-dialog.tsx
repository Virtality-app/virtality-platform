'use client'

import { folderRenameFormSchema } from '@/lib/bucket-target-form'
import {
  useBucketFolderPreview,
  useMoveBucketFolder,
} from '@virtality/react-query'
import type { BucketFolderRow } from '@virtality/shared/utils'
import { useMemo } from 'react'
import { BucketFolderObjectCount } from './bucket-folder-object-count'
import { BucketFolderReferencedObjectsWarning } from './bucket-folder-referenced-objects-warning'
import { BucketTargetDialog } from './bucket-target-dialog'
import { notifyBucketFolderOutcome } from './notify-bucket-folder-outcome'

type BucketFolderRenameDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  folder: BucketFolderRow | null
  onRenamed?: () => void
}

export function BucketFolderRenameDialog({
  open,
  onOpenChange,
  folder,
  onRenamed,
}: BucketFolderRenameDialogProps) {
  const previewQuery = useBucketFolderPreview(
    open && folder ? folder.prefix : null,
  )
  const { mutateAsync: moveFolder } = useMoveBucketFolder()
  const prefix = folder?.prefix ?? ''
  const schema = useMemo(() => folderRenameFormSchema(prefix), [prefix])

  return (
    <BucketTargetDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Rename folder'
      description='Changes the folder name and the CDN URL of every object inside.'
      source={folder?.prefix ?? null}
      schema={schema}
      defaultTarget={folder?.name ?? ''}
      targetLabel='New folder name'
      targetDescription='Renames the folder in place.'
      submitLabel='Rename folder'
      pendingLabel='Renaming…'
      failureMessage='Failed to rename folder'
      submitDisabled={previewQuery.isLoading}
      onSubmit={async (destinationPrefix) => {
        if (!folder) return
        const outcome = await moveFolder({
          sourcePrefix: folder.prefix,
          destinationPrefix,
        })
        notifyBucketFolderOutcome('Renamed', outcome)
        onRenamed?.()
        onOpenChange(false)
      }}
    >
      <BucketFolderObjectCount
        isLoading={previewQuery.isLoading}
        count={previewQuery.data?.objectCount ?? 0}
        verb='renamed'
      />
      <BucketFolderReferencedObjectsWarning
        referencedObjects={previewQuery.data?.referencedObjects ?? []}
        operation='rename'
      />
    </BucketTargetDialog>
  )
}
