import { describe, expect, it } from 'vitest'
import type { ExtendedPatientSession } from '@/types/models'
import { immersiveSessionFixture } from './immersive-session-fixture'
import { gameSessionFixture } from './game-session-fixture'
import {
  filterClinicalHistorySessions,
  filterExerciseSessions,
  isGameSession,
  filterCompletedClinicalSessions,
  filterSessionsBySearch,
  getSessionDisplayName,
  getClinicalHistorySessionDate,
  getClinicalHistorySessionStatusLabel,
  getSessionSourceProgramDisplayName,
  QUICK_START_SESSION_LABEL,
} from './session-history'

const baseSession = {
  id: 'session-1',
  patientId: 'patient-1',
  programId: null,
  status: 'COMPLETED',
  sourceReusableProgramId: null,
  sourceProgramName: null,
  nprs: null,
  notes: null,
  deletedAt: null,
  createdAt: new Date('2026-06-13T10:00:00.000Z'),
  completedAt: new Date('2026-06-13T11:00:00.000Z'),
} as ExtendedPatientSession

describe('session history helpers', () => {
  it('includes completed and interrupted sessions in clinical history', () => {
    const sessions = [
      { ...baseSession, id: 'completed', status: 'COMPLETED' },
      {
        ...baseSession,
        id: 'interrupted',
        status: 'INTERRUPTED',
        completedAt: null,
      },
      { ...baseSession, id: 'active', status: 'ACTIVE', completedAt: null },
    ] as ExtendedPatientSession[]

    expect(filterClinicalHistorySessions(sessions).map((s) => s.id)).toEqual([
      'completed',
      'interrupted',
    ])
    expect(filterCompletedClinicalSessions(sessions).map((s) => s.id)).toEqual([
      'completed',
    ])
  })

  it('uses completedAt for completed sessions and createdAt for interrupted sessions', () => {
    const interrupted = {
      ...baseSession,
      status: 'INTERRUPTED',
      completedAt: null,
    } as ExtendedPatientSession

    expect(getClinicalHistorySessionDate(baseSession)?.toISOString()).toBe(
      '2026-06-13T11:00:00.000Z',
    )
    expect(getClinicalHistorySessionDate(interrupted)?.toISOString()).toBe(
      '2026-06-13T10:00:00.000Z',
    )
  })

  it('labels clinical history statuses for the UI', () => {
    expect(getClinicalHistorySessionStatusLabel('COMPLETED')).toBe('Completed')
    expect(getClinicalHistorySessionStatusLabel('INTERRUPTED')).toBe(
      'Interrupted',
    )
    expect(getClinicalHistorySessionStatusLabel('ACTIVE')).toBeNull()
  })
})

describe('filterSessionsBySearch', () => {
  const sessions = [
    {
      ...baseSession,
      id: 'abc-123-def',
      sourceProgramName: 'Shoulder rehab',
      sourceReusableProgramId: 'program-1',
      status: 'COMPLETED',
    },
    {
      ...baseSession,
      id: 'ghi-456-jkl',
      sourceProgramName: null,
      sourceReusableProgramId: null,
      status: 'INTERRUPTED',
      completedAt: null,
    },
  ] as ExtendedPatientSession[]

  it('returns all sessions when the query is empty', () => {
    expect(filterSessionsBySearch(sessions, '')).toEqual(sessions)
    expect(filterSessionsBySearch(sessions, '   ')).toEqual(sessions)
  })

  it('matches program name, status label, and short id', () => {
    expect(filterSessionsBySearch(sessions, 'shoulder')).toHaveLength(1)
    expect(filterSessionsBySearch(sessions, 'interrupted')).toHaveLength(1)
    expect(filterSessionsBySearch(sessions, 'quick start')).toHaveLength(1)
    expect(filterSessionsBySearch(sessions, 'abc')).toHaveLength(1)
  })
})

describe('session source program display', () => {
  it('shows the stored source program name when available', () => {
    expect(
      getSessionSourceProgramDisplayName({
        sourceProgramName: 'Shoulder rehab',
        sourceReusableProgramId: 'program-1',
      }),
    ).toBe('Shoulder rehab')
  })

  it('shows Quick Start for ad hoc sessions without a source program', () => {
    expect(
      getSessionSourceProgramDisplayName({
        sourceProgramName: null,
        sourceReusableProgramId: null,
      }),
    ).toBe(QUICK_START_SESSION_LABEL)
  })

  it('keeps the stored name after the library program is renamed or retired', () => {
    expect(
      getSessionSourceProgramDisplayName({
        sourceProgramName: 'Original shoulder plan',
        sourceReusableProgramId: 'retired-program',
      }),
    ).toBe('Original shoulder plan')
  })

  it('does not depend on patient-program assignment lookups', () => {
    const session = {
      programId: 'legacy-patient-program',
      sourceProgramName: 'Migrated library program',
      sourceReusableProgramId: 'program-1',
    }

    expect(getSessionSourceProgramDisplayName(session)).toBe(
      'Migrated library program',
    )
  })
})

describe('immersive sessions in the history list', () => {
  const ride = immersiveSessionFixture('ride', '2026-10-03T10:00:00.000Z', {
    title: 'Lakeside ride',
  })

  it('finds an immersive session by its video title', () => {
    expect(filterSessionsBySearch([ride], 'lakeside')).toEqual([ride])
    expect(filterSessionsBySearch([ride], 'quick start')).toEqual([])
  })

  it('names an immersive session after its video', () => {
    expect(getSessionDisplayName(ride)).toBe('Lakeside ride')
  })
})

describe('game sessions in session history', () => {
  const game = gameSessionFixture('game', '2026-10-01T09:00:00.000Z')

  it('is a game session, not an exercise one', () => {
    expect(isGameSession(game)).toBe(true)
    expect(isGameSession(baseSession)).toBe(false)
    expect(
      filterExerciseSessions([baseSession, game]).map((s) => s.id),
    ).toEqual(['session-1'])
  })

  it('names the session after the game and finds it by that name', () => {
    expect(getSessionDisplayName(game)).toBe('Plank Object Catcher')
    expect(filterSessionsBySearch([baseSession, game], 'plank')).toEqual([game])
  })
})
