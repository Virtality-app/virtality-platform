'use client'

import { cn } from '@/lib/utils'

/** One progress line for an upload: a label above a bar at `percent`. */
export function ImmersiveVideoUploadProgress({
  label,
  percent,
}: {
  label: string
  percent: number
}) {
  return (
    <div className='space-y-1'>
      <p className='text-muted-foreground text-sm'>{label}</p>
      <div className='bg-muted h-2 overflow-hidden rounded-full'>
        <div
          className={cn('bg-primary h-full')}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}
