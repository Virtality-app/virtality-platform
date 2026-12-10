'use client'
/* eslint-disable i18next/no-literal-string -- PROTOTYPE, English only */

// PROTOTYPE — throwaway. One Game Run as a card in the run-by-run list.

import { Badge } from '@virtality/ui/components/badge'
import { cn } from '@/lib/utils'
import { formatSec, type PrototypeGameRun } from './prototype-game-session-data'

const PrototypeGameRunCard = ({
  run,
  best,
}: {
  run: PrototypeGameRun
  best: boolean
}) => (
  <div
    className={cn(
      'rounded-lg border p-4',
      best && 'border-vital-blue-700 dark:border-vital-blue-500',
      run.cutShort && 'border-dashed',
    )}
  >
    <div className='mb-3 flex items-center gap-2'>
      <span className='font-medium'>Run {run.runNumber}</span>
      {best ? (
        <Badge variant='secondary' className='font-normal'>
          Best
        </Badge>
      ) : null}
      {run.cutShort ? (
        <Badge variant='outline' className='font-normal'>
          Cut short
        </Badge>
      ) : null}
    </div>
    <div className='grid grid-cols-3 gap-y-3 text-sm'>
      <Stat label='Score' value={run.score} big />
      <Stat label='Level' value={run.level} big />
      <Stat label='Plank Time' value={formatSec(run.plankSec)} big />
      <Stat label='Best combo' value={`×${run.bestCombo}`} />
      <Stat label='Cubes' value={run.cubesPlaced} />
      <Stat
        label='Bombs cleared / hit'
        value={`${run.bombsDefused} / ${run.bombsExploded}`}
      />
    </div>
  </div>
)

const Stat = ({
  label,
  value,
  big,
}: {
  label: string
  value: string | number
  big?: boolean
}) => (
  <div>
    <div className='text-muted-foreground text-xs'>{label}</div>
    <div className={cn('tabular-nums', big && 'text-xl font-semibold')}>
      {value}
    </div>
  </div>
)

export default PrototypeGameRunCard
