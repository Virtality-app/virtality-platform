// PROTOTYPE: throwaway. A game or video is known by its picture first.
import { cn } from '@/lib/utils'
import Cover from '../shared/cover'
import type { Activity } from '../shared/types'

const ActivityName = ({ activity }: { activity: Activity }) => {
  if (activity.kind === 'exercise') return activity.title
  const [first, ...rest] = activity.title.split(' ')

  return (
    <>
      {/* The picture never ends a line without its name, unless the name is
          one long word that has to break. */}
      <span className={cn(first.length < 15 && 'whitespace-nowrap')}>
        <Cover
          activity={activity}
          className='mr-[0.2em] inline-grid size-auto h-[0.9em] w-[1.6em] rounded-lg align-middle'
        />
        {first}
      </span>
      {rest.length ? ` ${rest.join(' ')}` : null}
    </>
  )
}

export default ActivityName
