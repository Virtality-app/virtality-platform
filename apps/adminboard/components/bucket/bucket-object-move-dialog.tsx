'use client'

import { objectMoveFormSchema } from '@/lib/bucket-target-form'
import { notify } from '@/lib/notify'
import {
  useBucketObjectReferences,
  useMoveBucketObject,
} from '@virtality/react-query'
import type { BucketObjectRow } from '@virtality/shared/utils'
import { useMemo } from 'react'
import { BucketReferencedObjectWarning } from './bucket-referenced-object-warning'
import { BucketTargetDialog } from './bucket-target-dialog'

type BucketObjectMoveDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  object: BucketObjectRow | null
  onMoved?: () => void
}

export function BucketObjectMoveDialog({
  open,
  onOpenChange,
  object,
  onMoved,
}: BucketObjectMoveDialogProps) {
  const referencesQuery = useBucketObjectReferences(
    open && object ? object.objectKey : null,
  )
  const { mutateAsync: moveObject } = useMoveBucketObject()
  const objectKey = object?.objectKey ?? ''
  const schema = useMemo(() => objectMoveFormSchema(objectKey), [objectKey])

  return (
    <BucketTargetDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Move Bucket Object'
      description='Moves the object to a new key. Its CDN URL changes.'
      source={object?.objectKey ?? null}
      schema={schema}
      defaultTarget={objectKey}
      targetLabel='Destination object key'
      targetDescription='The full key, including any folder prefix.'
      submitLabel='Move'
      pendingLabel='Moving…'
      failureMessage='Failed to move Bucket Object'
      onSubmit={async (destinationObjectKey) => {
        if (!object) return
        const outcome = await moveObject({
          sourceObjectKey: object.objectKey,
          destinationObjectKey,
        })
        notify.success(`Moved to ${outcome.destinationObjectKey}`)
        onMoved?.()
        onOpenChange(false)
      }}
    >
      <BucketReferencedObjectWarning
        references={referencesQuery.data?.references ?? []}
        operation='move'
      />
    </BucketTargetDialog>
  )
}
