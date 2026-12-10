import type { Translate } from '@/i18n/translate'
import { addDays, differenceInMinutes, format, startOfDay } from 'date-fns'
import { isCompletedClinicalSession } from '@virtality/shared/utils'
import {
  getSessionDisplayName,
  isGameSession,
  isImmersiveSession,
} from '@/lib/session-history'

/** Rolling window shown on the home dashboard: today and the 6 days before. */
export const HOME_WINDOW_DAYS = 7

export type HomeSessionRow = {
  id: string
  patientId: string
  status: string
  createdAt: Date | string
  completedAt: Date | string | null
  sourceReusableProgramId: string | null
  sourceProgramName: string | null
  kind: 'EXERCISE' | 'IMMERSIVE_VIDEO' | 'GAME'
  sessionImmersiveVideo: {
    videoTitle: string
    startedAt: Date | string
    endedAt: Date | string | null
  } | null
  sessionGame: {
    gameTitle: string
    startedAt: Date | string
    endedAt: Date | string | null
  } | null
  patient: { id: string; name: string; image: string | null }
}

export type HomeSessionDay = {
  /** Local calendar day the bucket covers. */
  date: Date
  /** Short weekday label for the axis, e.g. "Mon". */
  label: string
  count: number
}

/**
 * A program, or for Immersive Sessions a video (`immersive: true`), or for
 * Game Sessions a game (`game: true`).
 */
export type HomeProgramCount = {
  name: string
  count: number
  immersive: boolean
  game: boolean
}

export type HomeLastSession = {
  id: string
  patientId: string
  patientName: string
  patientImage: string | null
  programName: string
  immersive: boolean
  game: boolean
  at: Date
  durationMin: number | null
  completed: boolean
}

export type HomeSessionsSummary = {
  days: HomeSessionDay[]
  windowStart: Date
  windowEnd: Date
  total: number
  deltaVsPriorWeek: number
  completed: number
  interrupted: number
  avgLengthMin: number | null
  headsetMinutes: number
  byProgram: HomeProgramCount[]
  lastSession: HomeLastSession | null
}

/** Start of the rolling window: local midnight, six days before `now`. */
export function homeWindowStart(now: Date): Date {
  return startOfDay(addDays(now, -(HOME_WINDOW_DAYS - 1)))
}

/** Fetch bound that also covers the prior week for the delta. */
export function homeFetchSince(now: Date): Date {
  return addDays(homeWindowStart(now), -HOME_WINDOW_DAYS)
}

function sessionAt(session: HomeSessionRow): Date {
  return new Date(session.createdAt)
}

function sessionDurationMin(session: HomeSessionRow): number | null {
  // An Immersive Session runs from play-ack to end, a Game Session from
  // load-ack to end, interrupted ones included.
  const timed = isImmersiveSession(session)
    ? session.sessionImmersiveVideo
    : isGameSession(session)
      ? session.sessionGame
      : null
  const [start, end] = timed
    ? [timed.startedAt, timed.endedAt]
    : [session.createdAt, session.completedAt]
  if (!end) return null
  const minutes = differenceInMinutes(new Date(end), new Date(start))
  return minutes < 0 ? null : minutes
}

function emptyDays(windowStart: Date): HomeSessionDay[] {
  return Array.from({ length: HOME_WINDOW_DAYS }, (_, i) => {
    const date = addDays(windowStart, i)
    return { date, label: format(date, 'EEE'), count: 0 }
  })
}

export function buildHomeSessionsSummary(
  sessions: HomeSessionRow[],
  now: Date,
): HomeSessionsSummary {
  const windowStart = homeWindowStart(now)
  const windowEnd = addDays(windowStart, HOME_WINDOW_DAYS)
  const priorStart = addDays(windowStart, -HOME_WINDOW_DAYS)

  const days = emptyDays(windowStart)
  const byProgram = new Map<string, HomeProgramCount>()
  let priorCount = 0
  let completed = 0
  let interrupted = 0
  let headsetMinutes = 0
  let lengthSum = 0
  let lengthCount = 0
  let latest: HomeSessionRow | null = null

  for (const session of sessions) {
    const at = sessionAt(session)
    if (at < priorStart || at >= windowEnd) continue
    if (at < windowStart) {
      priorCount += 1
      continue
    }

    const dayIndex = Math.floor(
      (startOfDay(at).getTime() - windowStart.getTime()) / 86_400_000,
    )
    const day = days[dayIndex]
    if (day) day.count += 1

    if (isCompletedClinicalSession(session.status)) completed += 1
    else interrupted += 1

    const durationMin = sessionDurationMin(session)
    if (durationMin !== null) {
      headsetMinutes += durationMin
      lengthSum += durationMin
      lengthCount += 1
    }

    const name = getSessionDisplayName(session)
    const immersive = isImmersiveSession(session)
    const game = isGameSession(session)
    const key = `${session.kind}:${name}`
    const entry = byProgram.get(key) ?? { name, count: 0, immersive, game }
    entry.count += 1
    byProgram.set(key, entry)

    if (!latest || at > sessionAt(latest)) latest = session
  }

  const total = completed + interrupted

  return {
    days,
    windowStart,
    windowEnd,
    total,
    deltaVsPriorWeek: total - priorCount,
    completed,
    interrupted,
    avgLengthMin: lengthCount ? Math.round(lengthSum / lengthCount) : null,
    headsetMinutes,
    byProgram: [...byProgram.values()].sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name),
    ),
    lastSession: latest
      ? {
          id: latest.id,
          patientId: latest.patientId,
          patientName: latest.patient.name,
          patientImage: latest.patient.image,
          programName: getSessionDisplayName(latest),
          immersive: isImmersiveSession(latest),
          game: isGameSession(latest),
          at: sessionAt(latest),
          durationMin: sessionDurationMin(latest),
          completed: isCompletedClinicalSession(latest.status),
        }
      : null,
  }
}

/** "3 h 40 m", "20 min", or "0 min". */
export function formatHeadsetTime(minutes: number, t: Translate): string {
  if (minutes < 60) return t('sessions.minutes', { count: minutes })
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest
    ? t('sessions.hoursMinutes', { hours, minutes: rest })
    : t('sessions.hours', { hours })
}

/** "+4 vs last week", "−2 vs last week", "Same as last week". */
export function formatWeekDelta(delta: number, t: Translate): string {
  if (delta === 0) return t('sessions.sameAsLastWeek')
  const sign = delta > 0 ? '+' : '−'
  return t('sessions.vsLastWeek', { sign, count: Math.abs(delta) })
}

/** "Sun 14 – Sat 20 Sep" (or with both months when the window spans two). */
export function formatHomeWindow(windowStart: Date, windowEnd: Date): string {
  const last = addDays(windowEnd, -1)
  const sameMonth = windowStart.getMonth() === last.getMonth()
  const startLabel = format(windowStart, sameMonth ? 'EEE d' : 'EEE d MMM')
  return `${startLabel} – ${format(last, 'EEE d MMM')}`
}
