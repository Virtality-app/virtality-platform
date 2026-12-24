// PROTOTYPE: throwaway.

import { cn } from '@/lib/utils'
import KindIcon from './kind-icon'
import type { Activity } from './types'

const Cover = ({
  activity,
  className,
}: {
  activity: Activity
  className?: string
}) =>
  // A background, so a thumbnail that fails to load leaves a plain tile.
  activity.thumbnailUrl ? (
    <span
      style={{ backgroundImage: `url("${activity.thumbnailUrl}")` }}
      className={cn(
        'bg-muted block size-12 shrink-0 rounded-md bg-cover bg-center',
        className,
      )}
    />
  ) : (
    <span
      className={cn(
        'bg-muted text-muted-foreground grid size-12 shrink-0 place-items-center rounded-md',
        className,
      )}
    >
      <KindIcon kind={activity.kind} className='size-1/2 max-h-8 max-w-8' />
    </span>
  )

export default Cover
