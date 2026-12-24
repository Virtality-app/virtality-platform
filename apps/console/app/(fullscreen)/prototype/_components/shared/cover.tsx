// PROTOTYPE: throwaway.

import { cn } from '@/lib/utils'
import KindIcon from './kind-icon'
import type { Activity } from './types'

/** The picture lies over an icon, which shows when there is none or it fails. */
const Cover = ({
  activity,
  className,
}: {
  activity: Activity
  className?: string
}) => (
  <span
    className={cn(
      'bg-muted text-muted-foreground relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-md',
      className,
    )}
  >
    <KindIcon kind={activity.kind} className='size-1/2 max-h-8 max-w-8' />
    {activity.thumbnailUrl ? (
      <span
        style={{ backgroundImage: `url("${activity.thumbnailUrl}")` }}
        className='absolute inset-0 bg-cover bg-center'
      />
    ) : null}
  </span>
)

export default Cover
