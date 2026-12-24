// PROTOTYPE: throwaway.

import Image from 'next/image'
import { Check, Plus } from 'lucide-react'
import type { Exercise } from '@virtality/db'
import { shouldBypassVercelImageOptimization } from '@virtality/shared/utils'
import { cn } from '@/lib/utils'

const LibraryTile = ({
  exercise,
  added,
  onToggle,
}: {
  exercise: Exercise
  added: boolean
  onToggle: () => void
}) => {
  const Icon = added ? Check : Plus
  return (
    <button
      type='button'
      aria-pressed={added}
      onClick={onToggle}
      className={cn(
        'hover:bg-muted focus-visible:ring-ring/50 flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-lg border text-left outline-none focus-visible:ring-[3px]',
        added && 'border-foreground bg-muted',
      )}
    >
      <span className='bg-muted relative block aspect-4/3 w-full'>
        <Image
          src={exercise.image ?? '/placeholder.svg'}
          alt=''
          fill
          sizes='200px'
          unoptimized={shouldBypassVercelImageOptimization(exercise.image)}
          className='object-contain'
        />
        <span
          className={cn(
            'absolute top-2 right-2 grid size-7 place-items-center rounded-full border',
            added ? 'bg-foreground text-background' : 'bg-background',
          )}
        >
          <Icon className='size-4' aria-hidden />
        </span>
      </span>
      <span className='p-2 text-sm font-medium break-words'>
        {exercise.displayName}
      </span>
    </button>
  )
}

export default LibraryTile
