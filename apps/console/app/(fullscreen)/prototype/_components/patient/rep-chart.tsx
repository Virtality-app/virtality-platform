// PROTOTYPE: throwaway. Every repetition as a bar, set by set. Tiring shows as
// a slope inside a set, warming up as sets that get taller.
/* eslint-disable i18next/no-literal-string */
import { useState } from 'react'
import { cn } from '@/lib/utils'
import type { RepSet } from './movement'
import RepTable from './rep-table'

const RepChart = ({ sets }: { sets: RepSet[] }) => {
  const [at, setAt] = useState<{ set: number; rep: number } | null>(null)
  const reps = sets.find((s) => s.set === at?.set)?.reps
  const score = reps?.find((r) => r.rep === at?.rep)?.score

  return (
    <figure>
      <figcaption className='text-muted-foreground mb-2 text-sm tabular-nums'>
        {at && score != null
          ? `Set ${at.set}, repetition ${at.rep}: ${score.toFixed(1)}%`
          : 'Each bar is one repetition. Point at one for its number.'}
      </figcaption>
      <div
        aria-hidden
        className='flex gap-3'
        onPointerLeave={() => setAt(null)}
      >
        <div className='text-muted-foreground flex h-32 w-10 shrink-0 flex-col justify-between text-right text-sm leading-none tabular-nums'>
          <span>100%</span>
          <span>0%</span>
        </div>
        {sets.map(({ set, reps }) => (
          <div
            key={set}
            style={{ flexGrow: reps.length }}
            className='min-w-0 basis-0'
          >
            <div className='border-border flex h-32 items-stretch border-y'>
              {reps.map(({ rep, score }) => (
                <div
                  key={rep}
                  onPointerEnter={() => setAt({ set, rep })}
                  onPointerDown={() => setAt({ set, rep })}
                  className='group flex min-w-0 flex-1 items-end justify-center px-px'
                >
                  <div
                    style={{ height: `${Math.min(100, Math.max(0, score))}%` }}
                    className={cn(
                      'w-full max-w-6 rounded-t-sm',
                      at?.set === set && at.rep === rep
                        ? 'bg-foreground'
                        : 'bg-foreground/55',
                    )}
                  />
                </div>
              ))}
            </div>
            <p className='text-muted-foreground mt-1 truncate text-sm'>
              Set {set}
            </p>
          </div>
        ))}
      </div>
      <RepTable sets={sets} />
    </figure>
  )
}

export default RepChart
