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
import type { BucketUploadResultItem } from '@virtality/shared/utils'
import { useEffect, useState } from 'react'
import { BucketUploadForm } from './bucket-upload-form'
import {
  BucketUploadResults,
  type BucketUploadOutcome,
} from './bucket-upload-results'

type BucketUploadDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentPrefix: string
  onUploaded?: (uploads: BucketUploadResultItem[]) => void
}

export function BucketUploadDialog({
  open,
  onOpenChange,
  currentPrefix,
  onUploaded,
}: BucketUploadDialogProps) {
  const [outcome, setOutcome] = useState<BucketUploadOutcome | null>(null)

  useEffect(() => {
    if (open) setOutcome(null)
  }, [open, currentPrefix])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='overflow-hidden sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>Upload Bucket Objects</DialogTitle>
          <DialogDescription>
            Each file gets its own object key and CDN URL.
          </DialogDescription>
        </DialogHeader>

        {outcome ? (
          <>
            <BucketUploadResults outcome={outcome} />
            <DialogFooter>
              <Button variant='outline' onClick={() => onOpenChange(false)}>
                Close
              </Button>
            </DialogFooter>
          </>
        ) : (
          <BucketUploadForm
            key={`${currentPrefix}:${open}`}
            currentPrefix={currentPrefix}
            onUploaded={(result) => {
              setOutcome(result)
              onUploaded?.(result.uploads)
            }}
            onCancel={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
