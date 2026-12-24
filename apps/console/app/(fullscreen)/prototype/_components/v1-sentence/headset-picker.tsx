// PROTOTYPE: throwaway.

import { cn } from '@/lib/utils'
import type { Headset } from '../shared/types'

const HeadsetPicker = ({
  headsets,
  selectedId,
  onPick,
}: {
  headsets: Headset[]
  selectedId?: string
  onPick: (id: string) => void
}) => (
  <div className='grid gap-2 md:grid-cols-3'>
    {headsets.map((headset) => (
      <button
        key={headset.id}
        type='button'
        disabled={Boolean(headset.session)}
        aria-pressed={headset.id === selectedId}
        onClick={() => onPick(headset.id)}
        className={cn(
          'hover:bg-muted focus-visible:ring-ring/50 min-h-20 cursor-pointer rounded-lg border px-4 text-left outline-none focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50',
          headset.id === selectedId && 'border-foreground bg-muted',
        )}
      >
        <span className='block text-base font-medium'>{headset.name}</span>
        <span className='text-muted-foreground flex items-center gap-2 text-sm'>
          {headset.online && !headset.session ? (
            <span
              className='size-2 rounded-full bg-green-600 dark:bg-green-400'
              aria-hidden
            />
          ) : null}
          {headset.session ? 'In use' : headset.online ? 'On' : 'Off'}
        </span>
      </button>
    ))}
  </div>
)

export default HeadsetPicker
