// PROTOTYPE: throwaway.

import { useState } from 'react'
import { cn } from '@/lib/utils'
import Cover from './cover'
import KindIcon from './kind-icon'
import type { Clinic } from './use-clinic'
import { KIND_LABEL, KINDS, type Activity } from './types'

const ActivityPicker = ({
  clinic,
  selected,
  onPick,
  className,
}: {
  clinic: Clinic
  selected?: Activity
  onPick: (activity: Activity) => void
  className?: string
}) => {
  const [kind, setKind] = useState(selected?.kind ?? 'exercise')

  return (
    <div className='flex w-full flex-col gap-3'>
      <div className='bg-muted grid grid-cols-3 gap-1 rounded-lg p-1'>
        {KINDS.map((k) => (
          <button
            key={k}
            type='button'
            aria-pressed={kind === k}
            onClick={() => setKind(k)}
            className={cn(
              'focus-visible:ring-ring/50 flex h-11 cursor-pointer items-center justify-center gap-2 rounded-md text-sm font-medium outline-none focus-visible:ring-[3px]',
              kind === k ? 'bg-card shadow-xs' : 'text-muted-foreground',
            )}
          >
            <KindIcon kind={k} className='size-4' />
            {KIND_LABEL[k]}
          </button>
        ))}
      </div>
      <div className={cn('grid gap-2 md:grid-cols-3', className)}>
        {clinic.byKind[kind].map((activity) => (
          <button
            key={activity.id}
            type='button'
            aria-pressed={selected?.id === activity.id}
            onClick={() => onPick(activity)}
            className={cn(
              'hover:bg-muted focus-visible:ring-ring/50 flex min-w-0 cursor-pointer items-center gap-3 rounded-lg border p-2 text-left outline-none focus-visible:ring-[3px]',
              selected?.id === activity.id && 'border-foreground bg-muted',
            )}
          >
            <Cover activity={activity} />
            <span className='min-w-0'>
              <span className='line-clamp-2 text-sm font-medium break-words'>
                {activity.title}
              </span>
              <span className='text-muted-foreground block text-xs'>
                {!activity.ready
                  ? 'Downloads first'
                  : activity.needsRoomScan && !clinic.roomScanned
                    ? 'Room scan first'
                    : activity.meta}
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

export default ActivityPicker
