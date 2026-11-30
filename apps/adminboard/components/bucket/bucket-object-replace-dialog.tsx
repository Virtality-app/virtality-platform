'use client'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type {
  BucketObjectRow,
  BucketReplaceOutcome,
} from '@virtality/shared/utils'
import { useEffect, useState } from 'react'
import { BucketObjectReplaceForm } from './bucket-object-replace-form'
import { BucketObjectReplaceResult } from './bucket-object-replace-result'

type BucketObjectReplaceDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  object: BucketObjectRow | null
  onReplaced?: () => void
}

export function BucketObjectReplaceDialog({
  open,
  onOpenChange,
  object,
  onReplaced,
}: BucketObjectReplaceDialogProps) {
  const [outcome, setOutcome] = useState<BucketReplaceOutcome | null>(null)

  useEffect(() => {
    if (open) setOutcome(null)
  }, [open, object])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>Replace Bucket Object</DialogTitle>
          <DialogDescription>
            Uploads the new content as a new object with its own CDN URL. The
            existing URL is not overwritten.
          </DialogDescription>
        </DialogHeader>

        {object ? (
          <div className='flex flex-col gap-1'>
            <p className='text-sm font-medium'>{object.name}</p>
            <p className='text-muted-foreground font-mono text-xs break-all'>
              {object.objectKey}
            </p>
          </div>
        ) : null}

        {outcome ? (
          <>
            <BucketObjectReplaceResult outcome={outcome} />
            <DialogFooter>
              <Button variant='outline' onClick={() => onOpenChange(false)}>
                Close
              </Button>
            </DialogFooter>
          </>
        ) : object ? (
          <BucketObjectReplaceForm
            key={`${object.objectKey}:${open}`}
            object={object}
            onReplaced={(result) => {
              setOutcome(result)
              onReplaced?.()
            }}
            onCancel={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
