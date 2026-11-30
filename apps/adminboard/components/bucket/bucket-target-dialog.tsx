'use client'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  BucketTargetForm,
  type BucketTargetFormProps,
} from './bucket-target-form'

type BucketTargetDialogProps = Omit<BucketTargetFormProps, 'onCancel'> & {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  /** The key or prefix being renamed or moved; null while none is picked. */
  source: string | null
}

/**
 * Rename or move one Bucket Object or folder. The form remounts for each
 * source, so its validation always checks against the right key.
 */
export function BucketTargetDialog({
  open,
  onOpenChange,
  title,
  description,
  source,
  ...formProps
}: BucketTargetDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {source ? (
          <>
            <p className='text-muted-foreground font-mono text-xs break-all'>
              {source}
            </p>
            <BucketTargetForm
              key={`${source}:${open}`}
              onCancel={() => onOpenChange(false)}
              {...formProps}
            />
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
