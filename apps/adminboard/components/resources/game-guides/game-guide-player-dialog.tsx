'use client'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

/** Plays a guide's video large, as the console will show it. */
export function GameGuidePlayerDialog({
  title,
  objectKey,
  src,
  open,
  onOpenChange,
}: {
  title: string
  objectKey: string
  src: string
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-w-4xl sm:max-w-4xl'>
        <DialogHeader>
          <DialogTitle>{title} guide</DialogTitle>
          <DialogDescription className='truncate font-mono text-xs'>
            {objectKey}
          </DialogDescription>
        </DialogHeader>
        <div className='bg-media overflow-hidden rounded-lg'>
          <video
            src={src}
            controls
            autoPlay
            controlsList='nodownload'
            className='aspect-video w-full'
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}
