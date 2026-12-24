// PROTOTYPE: throwaway.
/* eslint-disable i18next/no-literal-string */
// What is left of the patient dashboard: it exists only while a session does.
import { cn } from '@/lib/utils'
import Cover from './cover'
import Face from './face'
import LiveCounters from './live-counters'
import LiveFinish from './live-finish'
import LiveStatus from './live-status'
import LiveSteps from './live-steps'
import LiveTransport from './live-transport'
import { counters } from './session-clock'
import type { Clinic } from './use-clinic'
import type { Session } from './types'

const LiveSession = ({
  clinic,
  session,
  compact,
  hidePatient,
  onFinished,
}: {
  clinic: Clinic
  session: Session
  /** For a column or a slot instead of the whole screen. */
  compact?: boolean
  /** When the page already says who it is. */
  hidePatient?: boolean
  onFinished?: () => void
}) => {
  const { activity, phase, patient } = session
  const live = phase === 'running' || phase === 'paused'
  const side = !compact && (activity.steps.length > 1 || activity.thumbnailUrl)

  return (
    <section
      aria-label='Live session'
      className={cn(
        'grid w-full gap-10',
        side && 'items-center lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]',
      )}
    >
      <div className={cn('flex min-w-0 flex-col', compact ? 'gap-5' : 'gap-8')}>
        {hidePatient ? null : (
          <div className='flex items-center gap-3'>
            <Face person={patient} className='size-11' />
            <span className='ph-sensitive text-lg font-medium'>
              {patient.name}
            </span>
          </div>
        )}
        <LiveStatus session={session} />
        <h1
          className={cn(
            'font-semibold tracking-tight text-balance break-words',
            compact ? 'text-2xl' : 'text-4xl md:text-5xl',
          )}
        >
          {(live && counters(session)?.step.name) || activity.title}
        </h1>
        {phase === 'done' ? (
          <LiveFinish
            session={session}
            onDone={(note) => {
              clinic.finish(session.id, note)
              onFinished?.()
            }}
          />
        ) : (
          <>
            {live ? <LiveCounters session={session} compact={compact} /> : null}
            <LiveTransport
              session={session}
              compact={compact}
              onAct={(action) => {
                clinic.act(session.id, action)
                if (action === 'cancel') onFinished?.()
              }}
            />
          </>
        )}
      </div>
      {side ? (
        activity.steps.length ? (
          <LiveSteps session={session} />
        ) : (
          <Cover
            activity={activity}
            className='aspect-video size-auto w-full rounded-xl'
          />
        )
      ) : null}
    </section>
  )
}

export default LiveSession
