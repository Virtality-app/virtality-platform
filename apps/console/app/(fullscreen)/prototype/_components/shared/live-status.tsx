// PROTOTYPE: throwaway.
/* eslint-disable i18next/no-literal-string */
import { Loader2, RectangleGoggles } from 'lucide-react'
import type { Session } from './types'

const LiveStatus = ({
  session,
  online,
}: {
  session: Session
  online: boolean
}) => {
  const { phase, headsetName, activity, stepIndex } = session
  if (phase === 'download' || phase === 'waiting') {
    return (
      <p className='flex items-center gap-2 text-base'>
        <Loader2 className='size-5 shrink-0 animate-spin' aria-hidden />
        {phase === 'download'
          ? `Downloading to ${headsetName}: ${session.download}%. It starts by itself.`
          : `Turn on ${headsetName} and put it on. It starts by itself.`}
      </p>
    )
  }
  if (!online && phase !== 'done') {
    return (
      <p
        aria-live='polite'
        className='flex items-center gap-2 text-base text-amber-800 dark:text-amber-300'
      >
        <RectangleGoggles className='size-5 shrink-0' aria-hidden />
        {headsetName} is off. The session goes on when it’s back.
      </p>
    )
  }
  return (
    <p className='flex flex-wrap items-center gap-x-2 text-sm font-medium'>
      {phase === 'done' ? null : (
        <span
          className='size-2.5 rounded-full bg-green-600 dark:bg-green-400'
          aria-hidden
        />
      )}
      {phase === 'done'
        ? 'Session finished'
        : phase === 'paused'
          ? 'Paused'
          : 'In session'}
      {activity.steps.length && phase !== 'done' ? (
        <span className='text-muted-foreground font-normal tabular-nums'>
          Exercise {stepIndex + 1} of {activity.steps.length}
        </span>
      ) : null}
    </p>
  )
}

export default LiveStatus
