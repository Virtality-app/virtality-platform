// PROTOTYPE: throwaway.
/* eslint-disable i18next/no-literal-string */
import { Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import { Button } from '@virtality/ui/components/button'
import { cn } from '@/lib/utils'
import type { Session, SessionAction } from './types'

/** Videos cannot pause on the headset today, so they only show End session. */
const LiveTransport = ({
  session,
  compact,
  onAct,
}: {
  session: Session
  compact?: boolean
  onAct: (action: SessionAction) => void
}) => {
  const steps = session.activity.steps.length
  const size = cn('h-14 text-base', compact ? 'px-4' : 'px-6')

  if (session.phase === 'download' || session.phase === 'waiting') {
    return (
      <Button
        variant='outline'
        className={cn(size, 'self-start')}
        onClick={() => onAct('cancel')}
      >
        Cancel
      </Button>
    )
  }
  return (
    <div className='flex w-full flex-wrap gap-3'>
      {steps > 1 ? (
        <Button
          variant='outline'
          className={size}
          aria-label='Previous exercise'
          disabled={session.stepIndex === 0}
          onClick={() => onAct('previous')}
        >
          <SkipBack className='size-5' />
        </Button>
      ) : null}
      {session.activity.kind === 'video' ? null : (
        <Button
          variant='primary'
          className={cn(size, 'min-w-32 flex-1')}
          onClick={() => onAct('pause')}
        >
          {session.phase === 'paused' ? (
            <Play className='size-5 fill-current' />
          ) : (
            <Pause className='size-5 fill-current' />
          )}
          {session.phase === 'paused' ? 'Resume' : 'Pause'}
        </Button>
      )}
      {steps > 1 ? (
        <Button
          variant='outline'
          className={size}
          aria-label='Next exercise'
          disabled={session.stepIndex === steps - 1}
          onClick={() => onAct('next')}
        >
          <SkipForward className='size-5' />
        </Button>
      ) : null}
      <Button
        variant='outline'
        className={cn(
          size,
          'text-destructive hover:text-destructive border-red-600/40',
        )}
        onClick={() => onAct('end')}
      >
        End session
      </Button>
    </div>
  )
}

export default LiveTransport
