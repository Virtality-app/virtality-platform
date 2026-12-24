// PROTOTYPE: throwaway.
// What is left of the patient dashboard: it exists only while a session does.
/* eslint-disable i18next/no-literal-string */
import { cn } from '@/lib/utils'
import Face from './face'
import LiveCounters from './live-counters'
import LiveFinish from './live-finish'
import LiveScan from './live-scan'
import LiveSide from './live-side'
import LiveStatus from './live-status'
import LiveTransport from './live-transport'
import { counters } from './session-clock'
import type { Clinic } from './use-clinic'
import type { Session, SessionAction } from './types'

const LiveSession = ({
  clinic,
  session,
  onFinished,
}: {
  clinic: Clinic
  session: Session
  onFinished: () => void
}) => {
  const { activity, phase, patient } = session
  const live = phase === 'running' || phase === 'paused'
  const online = clinic.headsets.some(
    (h) => h.id === session.headsetId && h.online,
  )
  const casting = clinic.casting && phase !== 'done'
  const side =
    casting || activity.steps.length > 1 || Boolean(activity.thumbnailUrl)
  const act = (action: SessionAction) => {
    clinic.act(session.id, action)
    if (action === 'cancel') onFinished()
  }

  if (phase === 'scan' || phase === 'scan-lost' || phase === 'scanned')
    return <LiveScan session={session} online={online} onAct={act} />
  return (
    <section
      aria-label='Live session'
      className={cn(
        'grid w-full gap-10',
        side && 'items-center',
        side &&
          (casting
            ? 'lg:grid-cols-2'
            : 'lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]'),
      )}
    >
      <div className='flex min-w-0 flex-col gap-8'>
        <div className='flex items-center gap-3'>
          <Face person={patient} className='size-11' />
          <span className='ph-sensitive text-lg font-medium'>
            {patient.name}
          </span>
        </div>
        <LiveStatus session={session} online={online} />
        <h1 className='text-4xl font-semibold tracking-tight text-balance break-words md:text-5xl'>
          {(live && counters(session)?.step.name) || activity.title}
        </h1>
        {phase === 'done' ? (
          <LiveFinish
            session={session}
            onDone={(note) => {
              clinic.finish(session.id, note)
              onFinished()
            }}
          />
        ) : (
          <>
            {live ? <LiveCounters session={session} /> : null}
            <LiveTransport
              session={session}
              casting={clinic.casting}
              onCast={clinic.toggleCasting}
              onAct={act}
            />
          </>
        )}
      </div>
      {side ? (
        <LiveSide session={session} online={online} casting={casting} />
      ) : null}
    </section>
  )
}

export default LiveSession
