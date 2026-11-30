'use client'

import { Button } from '@/components/ui/button'
import { notify } from '@/lib/notify'
import type { BucketUploadResultItem } from '@virtality/shared/utils'
import { Copy } from 'lucide-react'

/** One uploaded file, with its key and a Copy CDN URL button. */
export function BucketUploadResultRow({
  upload,
}: {
  upload: BucketUploadResultItem
}) {
  const copyCdnUrl = () => {
    void navigator.clipboard.writeText(upload.cdnUrl)
    notify.success('CDN URL copied')
  }

  return (
    <div className='flex items-start justify-between gap-3 rounded-md border p-3'>
      <div className='min-w-0 flex-1'>
        <p className='truncate font-medium' title={upload.filename}>
          {upload.filename}
        </p>
        <p
          className='text-muted-foreground truncate font-mono text-xs'
          title={upload.objectKey}
        >
          {upload.objectKey}
        </p>
      </div>
      <Button
        size='sm'
        variant='outline'
        className='shrink-0'
        onClick={copyCdnUrl}
      >
        <Copy />
        Copy CDN URL
      </Button>
    </div>
  )
}
