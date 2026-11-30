'use client'

import { Button } from '@/components/ui/button'
import { notify } from '@/lib/notify'
import type { BucketReplaceOutcome } from '@virtality/shared/utils'
import { Copy } from 'lucide-react'

/** The new object a replacement made, with its CDN URL to copy. */
export function BucketObjectReplaceResult({
  outcome,
}: {
  outcome: BucketReplaceOutcome
}) {
  const copyCdnUrl = () => {
    void navigator.clipboard.writeText(outcome.newCdnUrl)
    notify.success('CDN URL copied')
  }

  return (
    <div className='flex flex-col gap-3 rounded-md border p-3'>
      <div className='min-w-0'>
        <p className='text-sm font-medium'>Replacement uploaded</p>
        <p className='text-muted-foreground truncate font-mono text-xs'>
          {outcome.newObjectKey}
        </p>
      </div>
      <Button size='sm' variant='outline' onClick={copyCdnUrl}>
        <Copy />
        Copy new CDN URL
      </Button>
      <p className='text-muted-foreground text-xs'>
        {outcome.oldObjectDeleted
          ? 'The previous object was deleted from storage.'
          : 'The previous object was kept in storage.'}
      </p>
    </div>
  )
}
