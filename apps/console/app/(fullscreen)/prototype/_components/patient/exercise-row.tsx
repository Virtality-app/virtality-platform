// PROTOTYPE: throwaway. One exercise: how far they moved, and on a tap the
// repetitions behind it.
/* eslint-disable i18next/no-literal-string */
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { RepSet } from './movement'
import MovementFigures, { type Movement } from './movement-figures'
import RepChart from './rep-chart'

const ExerciseRow = ({
  name,
  plan,
  movement,
  sets,
  hideFigures,
  open,
  onToggle,
}: {
  name: string
  plan: string
  movement: Movement | null
  sets: RepSet[]
  /** The only exercise done: the session already says the same. */
  hideFigures: boolean
  open: boolean
  onToggle: () => void
}) => (
  <li>
    <button
      type='button'
      aria-expanded={open}
      disabled={!movement}
      onClick={onToggle}
      className='hover:bg-muted/60 focus-visible:ring-ring/50 flex min-h-12 w-full cursor-pointer items-center gap-4 py-2 text-left outline-none focus-visible:ring-[3px] disabled:pointer-events-none'
    >
      <span className='min-w-0 flex-1'>
        {name} <span className='text-muted-foreground'>{plan}</span>
      </span>
      <span
        className={cn(
          'shrink-0 tabular-nums',
          movement ? 'font-medium' : 'text-muted-foreground',
        )}
      >
        {movement ? `${Math.round(movement.average)}%` : 'Not done'}
      </span>
      <ChevronDown
        className={cn(
          'text-muted-foreground size-5 shrink-0 transition-transform duration-200',
          open && 'rotate-180',
          !movement && 'invisible',
        )}
        aria-hidden
      />
    </button>
    {open && movement ? (
      <div className='flex flex-col gap-6 pt-2 pb-6'>
        {sets.length ? <RepChart sets={sets} /> : null}
        {hideFigures ? null : <MovementFigures movement={movement} />}
      </div>
    ) : null}
  </li>
)

export default ExerciseRow
