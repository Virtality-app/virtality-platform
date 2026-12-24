// PROTOTYPE: throwaway.
/* eslint-disable i18next/no-literal-string */
import { Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import { Button } from '@virtality/ui/components/button'
import { cn } from '@/lib/utils'
import CastButton from './cast-button'
import type { Session, SessionAction } from './types'

/** Videos cannot pause on the headset today, so they only show End session. */
const LiveTransport = ({
  session,
  casting,
  onCast,
  onAct,
}: {
  session: Session
  casting: boolean
  onCast: () => void
  onAct: (action: SessionAction) => void
}) => {
  const steps = session.activity.steps.length
  const size = 'h-14 px-6 text-base'

  if (session.phase === 'download' || session.phase === 'waiting') {
    return (
      <div className='flex flex-wrap gap-3'>
        <Button
          variant='outline'
          className={size}
          onClick={() => onAct('cancel')}
        >
          Cancel
        </Button>
        <CastButton casting={casting} onCast={onCast} />
      </div>
    )
  }
  return (
    <div data-tour='guide-transport' className='flex w-full flex-wrap gap-3'>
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
      <CastButton casting={casting} onCast={onCast} />
      <Button
        variant='outline'
        className={cn(
          size,
          'text-destructive hover:text-destructive border-red-600/40',
        )}
        data-tour='guide-end'
        onClick={() => onAct('end')}
      >
        End session
      </Button>
    </div>
  )
}

export default LiveTransport
