'use client'

import { objectRenameFormSchema } from '@/lib/bucket-target-form'
import { notify } from '@/lib/notify'
import {
  useBucketObjectReferences,
  useMoveBucketObject,
} from '@virtality/react-query'
import {
  getBucketObjectParentPrefix,
  type BucketObjectRow,
} from '@virtality/shared/utils'
import { useMemo } from 'react'
import { BucketReferencedObjectWarning } from './bucket-referenced-object-warning'
import { BucketTargetDialog } from './bucket-target-dialog'

type BucketObjectRenameDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  object: BucketObjectRow | null
  onRenamed?: () => void
}

export function BucketObjectRenameDialog({
  open,
  onOpenChange,
  object,
  onRenamed,
}: BucketObjectRenameDialogProps) {
  const referencesQuery = useBucketObjectReferences(
    open && object ? object.objectKey : null,
  )
  const { mutateAsync: moveObject } = useMoveBucketObject()
  const objectKey = object?.objectKey ?? ''
  const schema = useMemo(() => objectRenameFormSchema(objectKey), [objectKey])
  const parentPrefix = getBucketObjectParentPrefix(objectKey)

  return (
    <BucketTargetDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Rename Bucket Object'
      description='Changes the filename and the CDN URL. The object stays in its folder.'
      source={object?.objectKey ?? null}
      schema={schema}
      defaultTarget={object?.name ?? ''}
      targetLabel='New filename'
      targetDescription={`Renames within ${parentPrefix || 'the bucket root'}.`}
      submitLabel='Rename'
      pendingLabel='Renaming…'
      failureMessage='Failed to rename Bucket Object'
      onSubmit={async (destinationObjectKey) => {
        if (!object) return
        const outcome = await moveObject({
          sourceObjectKey: object.objectKey,
          destinationObjectKey,
        })
        notify.success(`Renamed to ${outcome.destinationObjectKey}`)
        onRenamed?.()
        onOpenChange(false)
      }}
    >
      <BucketReferencedObjectWarning
        references={referencesQuery.data?.references ?? []}
        operation='rename'
      />
    </BucketTargetDialog>
  )
}
