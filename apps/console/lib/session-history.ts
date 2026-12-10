import type { PatientSession } from '@virtality/db'
import {
  isClinicalHistorySession,
  isCompletedClinicalSession,
  isInterruptedClinicalSession,
} from '@virtality/shared/utils'
import type { ExtendedPatientSession } from '@/types/models'

export const QUICK_START_SESSION_LABEL = 'Quick Start'

export function getSessionSourceProgramDisplayName(
  session: Pick<
    PatientSession,
    'sourceProgramName' | 'sourceReusableProgramId'
  >,
): string {
  const storedName = session.sourceProgramName?.trim()
  if (storedName) return storedName

  if (!session.sourceReusableProgramId) {
    return QUICK_START_SESSION_LABEL
  }

  return 'Unknown program'
}

type ImmersiveVideoTitle = {
  sessionImmersiveVideo?: { videoTitle: string } | null
}

/** An **Immersive Session**: one video played, with no exercises. */
export function isImmersiveSession(
  session: Pick<PatientSession, 'kind'>,
): boolean {
  return session.kind === 'IMMERSIVE_VIDEO'
}

type GameTitle = {
  sessionGame?: { gameTitle: string } | null
}

/** A **Game Session**: one game played, with no exercises. */
export function isGameSession(session: Pick<PatientSession, 'kind'>): boolean {
  return session.kind === 'GAME'
}

/** Sessions that ran exercises, for every exercise-only number. */
export function filterExerciseSessions<T extends Pick<PatientSession, 'kind'>>(
  sessions: T[],
): T[] {
  return sessions.filter(
    (session) => !isImmersiveSession(session) && !isGameSession(session),
  )
}

/**
 * The video title for an Immersive Session, the game title for a Game
 * Session, the program name otherwise.
 */
export function getSessionDisplayName(
  session: Pick<
    PatientSession,
    'kind' | 'sourceProgramName' | 'sourceReusableProgramId'
  > &
    ImmersiveVideoTitle &
    GameTitle,
): string {
  if (isImmersiveSession(session) && session.sessionImmersiveVideo) {
    return session.sessionImmersiveVideo.videoTitle
  }
  if (isGameSession(session) && session.sessionGame) {
    return session.sessionGame.gameTitle
  }
  return getSessionSourceProgramDisplayName(session)
}

export function filterClinicalHistorySessions(
  sessions: ExtendedPatientSession[],
): ExtendedPatientSession[] {
  return sessions.filter((session) => isClinicalHistorySession(session.status))
}

export function filterCompletedClinicalSessions(
  sessions: ExtendedPatientSession[],
): ExtendedPatientSession[] {
  return sessions.filter((session) =>
    isCompletedClinicalSession(session.status),
  )
}

export function getClinicalHistorySessionDate(
  session: ExtendedPatientSession,
): Date | null {
  if (isCompletedClinicalSession(session.status) && session.completedAt) {
    return new Date(session.completedAt)
  }

  if (isInterruptedClinicalSession(session.status) && session.createdAt) {
    return new Date(session.createdAt)
  }

  return null
}

export function getClinicalHistorySessionStatusLabel(
  status: string,
): 'Completed' | 'Interrupted' | null {
  if (isCompletedClinicalSession(status)) return 'Completed'
  if (isInterruptedClinicalSession(status)) return 'Interrupted'
  return null
}

export type SessionListRow = Pick<
  PatientSession,
  'id' | 'status' | 'sourceProgramName' | 'sourceReusableProgramId' | 'kind'
> &
  ImmersiveVideoTitle &
  GameTitle

export function filterSessionsBySearch<T extends SessionListRow>(
  sessions: T[],
  query: string,
): T[] {
  const normalizedQuery = query.trim().toLowerCase()
  if (!normalizedQuery) return sessions

  return sessions.filter((session) => {
    const statusLabel = getClinicalHistorySessionStatusLabel(session.status)
    const haystack = [
      session.id,
      session.id.split('-')[0],
      getSessionDisplayName(session),
      statusLabel,
      session.status,
    ]
      .filter((value): value is string => Boolean(value))
      .join(' ')
      .toLowerCase()

    return haystack.includes(normalizedQuery)
  })
}
