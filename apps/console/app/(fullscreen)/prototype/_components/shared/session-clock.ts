// PROTOTYPE: throwaway. A pretend session that counts by itself.
import type { Session, SessionAction, Step } from './types'

export const SECONDS_PER_REP = 2
const SCAN_SECONDS = 10
const stepLength = (step: Step) => step.sets * step.reps * SECONDS_PER_REP

export function tick(session: Session, online: boolean): Session {
  switch (session.phase) {
    case 'scan':
      if (!online) return session
      return session.scan >= SCAN_SECONDS
        ? { ...session, phase: 'scanned' }
        : { ...session, scan: session.scan + 1 }
    case 'download': {
      const download = session.download + 20
      return download >= 100
        ? { ...session, download: 100, phase: 'waiting' }
        : { ...session, download }
    }
    case 'waiting':
      return online ? { ...session, phase: 'running' } : session
    case 'running': {
      if (!online) return session
      const next = {
        ...session,
        elapsed: session.elapsed + 1,
        stepElapsed: session.stepElapsed + 1,
      }
      const step = session.activity.steps[session.stepIndex]
      if (!step || next.stepElapsed < stepLength(step)) return next
      return moveTo(next, session.stepIndex + 1)
    }
    default:
      return session
  }
}

const moveTo = (session: Session, stepIndex: number): Session =>
  stepIndex >= session.activity.steps.length
    ? { ...session, phase: 'done' }
    : { ...session, stepIndex: Math.max(0, stepIndex), stepElapsed: 0 }

export function act(session: Session, action: SessionAction): Session {
  switch (action) {
    case 'pause':
      return {
        ...session,
        phase: session.phase === 'paused' ? 'running' : 'paused',
      }
    case 'scan':
      return { ...session, phase: 'scan', scan: 0 }
    case 'play':
      return { ...session, phase: 'waiting' }
    case 'next':
      return moveTo(session, session.stepIndex + 1)
    case 'previous':
      return moveTo(session, session.stepIndex - 1)
    default:
      return { ...session, phase: 'done' }
  }
}

export function counters({ activity, stepIndex, stepElapsed }: Session) {
  const step = activity.steps[stepIndex]
  if (!step) return null
  const reps = Math.floor(stepElapsed / SECONDS_PER_REP)
  return {
    step,
    set: Math.min(step.sets, Math.floor(reps / step.reps) + 1),
    rep: reps % step.reps,
  }
}

export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
