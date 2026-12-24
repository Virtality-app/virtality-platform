// PROTOTYPE: throwaway. The period at a glance, before any single session.
/* eslint-disable i18next/no-literal-string */
import {
  formatGameSeconds,
  getGameSessionFigures,
} from '@/lib/game-session-display'
import type { SessionListRowModel } from '@/lib/session-list-row'
import { filterCompletedClinicalSessions } from '@/lib/session-history'
import {
  getDoseTrend,
  getImmersiveVideoSummary,
  getSessionDurationTrend,
  getVisitConsistency,
} from '@/lib/session-metrics'
import Figure from './figure'
import MovementChart from './movement-chart'
import VisitGaps from './visit-gaps'

const mean = (values: number[]) =>
  values.length ? values.reduce((a, b) => a + b, 0) / values.length : null
const whole = (value: number) =>
  value.toLocaleString(undefined, { maximumFractionDigits: 0 })
const ACTIVITY = { CYCLING: 'cycling', WALKING: 'walking' }

/** Rows oldest first. */
const PatientProgress = ({ rows }: { rows: SessionListRowModel[] }) => {
  const sessions = rows.map((r) => r.session)
  const completed = filterCompletedClinicalSessions(sessions)
  const { avgDaysBetween, gaps } = getVisitConsistency(completed)
  const minutes = mean(
    getSessionDurationTrend(completed).map((s) => s.durationMin),
  )
  const loads = getDoseTrend(completed).map((s) => s.dose)
  const load = mean(loads)
  const runs = sessions.flatMap((s) => s.sessionGame?.runs ?? [])
  const video = getImmersiveVideoSummary(sessions)

  return (
    <div className='flex flex-col gap-6'>
      <MovementChart rows={rows} />
      <dl className='grid grid-cols-2 gap-x-6 gap-y-5 xl:grid-cols-4'>
        <Figure
          label='Completed'
          value={completed.length}
          unit={completed.length === 1 ? 'session' : 'sessions'}
          hint={
            avgDaysBetween == null
              ? undefined
              : avgDaysBetween < 1.5
                ? 'about every day'
                : `every ${avgDaysBetween.toFixed(1)} days on average`
          }
        />
        {minutes == null ? null : (
          <Figure
            label='Exercise session length'
            value={minutes.toFixed(1)}
            unit='min'
            hint='on average'
          />
        )}
        {load == null ? null : (
          <Figure
            label='Planned load'
            value={whole(loads.reduce((a, b) => a + b, 0))}
            hint={`${whole(load)} a session: sets × reps × hold × speed`}
          />
        )}
        {video ? (
          <Figure
            label='Video'
            value={video.totalMin.toFixed(1)}
            unit='min'
            hint={video.byActivity
              .map((a) => `${a.count} × ${ACTIVITY[a.activity]}`)
              .join(', ')}
          />
        ) : null}
        {runs.length ? (
          <Figure
            label='Plank time'
            value={formatGameSeconds(getGameSessionFigures(runs).totalPlankSec)}
            unit='min'
            hint={
              runs.length === 1
                ? 'in 1 game run'
                : `in ${runs.length} game runs`
            }
          />
        ) : null}
      </dl>
      <VisitGaps gaps={gaps} />
    </div>
  )
}

export default PatientProgress
