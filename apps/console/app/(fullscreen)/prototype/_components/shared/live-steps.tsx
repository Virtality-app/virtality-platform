// PROTOTYPE: throwaway.

import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Session } from './types'

const LiveSteps = ({ session }: { session: Session }) => (
  <ol className='grid gap-2'>
    {session.activity.steps.map((step, index) => (
      <li
        key={index}
        aria-current={index === session.stepIndex ? 'step' : undefined}
        className={cn(
          'flex items-center gap-3 rounded-lg border px-4 py-3 text-sm',
          index === session.stepIndex
            ? 'border-foreground font-medium'
            : 'text-muted-foreground',
        )}
      >
        <span className='w-5 tabular-nums'>
          {index < session.stepIndex ? (
            <Check className='size-4' aria-label='Done' />
          ) : (
            index + 1
          )}
        </span>
        <span className='flex-1'>{step.name}</span>
        <span className='tabular-nums'>
          {step.sets} × {step.reps}
        </span>
      </li>
    ))}
  </ol>
)

export default LiveSteps
