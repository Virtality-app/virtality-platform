'use client'

import { folderMoveFormSchema } from '@/lib/bucket-target-form'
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

type BucketFolderMoveDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  folder: BucketFolderRow | null
  onMoved?: () => void
}

export function BucketFolderMoveDialog({
  open,
  onOpenChange,
  folder,
  onMoved,
}: BucketFolderMoveDialogProps) {
  const previewQuery = useBucketFolderPreview(
    open && folder ? folder.prefix : null,
  )
  const { mutateAsync: moveFolder } = useMoveBucketFolder()
  const prefix = folder?.prefix ?? ''
  const schema = useMemo(() => folderMoveFormSchema(prefix), [prefix])

  return (
    <BucketTargetDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Move folder'
      description='Moves every object under the folder to a new prefix. Their CDN URLs change.'
      source={folder?.prefix ?? null}
      schema={schema}
      defaultTarget={folder?.prefix ?? ''}
      targetLabel='Destination folder prefix'
      targetDescription='The full prefix, ending in a slash for a nested folder.'
      submitLabel='Move folder'
      pendingLabel='Moving…'
      failureMessage='Failed to move folder'
      submitDisabled={previewQuery.isLoading}
      onSubmit={async (destinationPrefix) => {
        if (!folder) return
        const outcome = await moveFolder({
          sourcePrefix: folder.prefix,
          destinationPrefix,
        })
        notifyBucketFolderOutcome('Moved', outcome)
        onMoved?.()
        onOpenChange(false)
      }}
    >
      <BucketFolderObjectCount
        isLoading={previewQuery.isLoading}
        count={previewQuery.data?.objectCount ?? 0}
        verb='moved'
      />
      <BucketFolderReferencedObjectsWarning
        referencedObjects={previewQuery.data?.referencedObjects ?? []}
        operation='move'
      />
    </BucketTargetDialog>
  )
}
