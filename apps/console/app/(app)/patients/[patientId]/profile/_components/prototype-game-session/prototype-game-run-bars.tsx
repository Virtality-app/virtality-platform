'use client'
/* eslint-disable i18next/no-literal-string -- PROTOTYPE, English only */

// PROTOTYPE — throwaway. Per-run bars: Plank Time against run length, so the
// gap shows how long the patient was up during the run.

import { cn } from '@/lib/utils'
import { formatSec, type PrototypeGameRun } from './prototype-game-session-data'

const PrototypeGameRunBars = ({ runs }: { runs: PrototypeGameRun[] }) => {
  const max = Math.max(...runs.map((run) => run.runSec))

  return (
    <div className='flex flex-col gap-3'>
      {runs.map((run) => (
        <div
          key={run.runNumber}
          className='grid grid-cols-[4rem_1fr_6rem] items-center gap-3 text-sm'
        >
          <span className='text-muted-foreground'>Run {run.runNumber}</span>
          <div className='bg-muted relative h-5 rounded-md'>
            <div
              className='absolute inset-y-0 left-0 rounded-md border border-zinc-300 dark:border-zinc-600'
              style={{ width: `${(run.runSec / max) * 100}%` }}
            />
            <div
              className={cn(
                'absolute inset-y-0 left-0 rounded-md bg-[hsl(150_90%_45%)]',
                run.cutShort && 'opacity-50',
              )}
              style={{ width: `${(run.plankSec / max) * 100}%` }}
            />
          </div>
          <span className='text-right tabular-nums'>
            {formatSec(run.plankSec)}
            <span className='text-muted-foreground'>
              {' '}
              / {formatSec(run.runSec)}
            </span>
          </span>
        </div>
      ))}
      <p className='text-muted-foreground text-xs'>
        Green: Plank Time. Outline: run length. A faded bar is a run cut short.
      </p>
    </div>
  )
}

export default PrototypeGameRunBars
