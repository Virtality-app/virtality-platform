import type { GameRun } from '@virtality/db'
import type { ExtendedPatientSession } from '@/types/models'

/** A test Game Run; every figure can be overridden. */
export function gameRunFixture(
  runNumber: number,
  overrides: Partial<GameRun> = {},
): GameRun {
  return {
    id: `run-${runNumber}`,
    sessionGameId: 'game-1',
    runNumber,
    score: 100 * runNumber,
    level: runNumber,
    bestCombo: 4,
    cubesPlaced: 20,
    bombsDefused: 3,
    bombsExploded: 1,
    runSec: 90,
    plankSec: 60,
    cutShort: false,
    createdAt: new Date('2026-06-13T10:05:00.000Z'),
    ...overrides,
  }
}

/** A test Game Session; `endedAt` defaults to 15 minutes after `at`. */
export function gameSessionFixture(
  id: string,
  at: string,
  options: {
    status?: 'COMPLETED' | 'INTERRUPTED'
    title?: string
    gameId?: string | null
    minutes?: number
    runs?: GameRun[]
  } = {},
): ExtendedPatientSession {
  const status = options.status ?? 'COMPLETED'
  const startedAt = new Date(at)
  const endedAt = new Date(
    startedAt.getTime() + (options.minutes ?? 15) * 60_000,
  )
  return {
    id,
    patientId: 'patient-1',
    programId: null,
    kind: 'GAME',
    status,
    sourceReusableProgramId: null,
    sourceProgramName: null,
    nprs: null,
    notes: null,
    deletedAt: null,
    createdAt: startedAt,
    completedAt: status === 'COMPLETED' ? endedAt : null,
    sessionExercise: [],
    sessionData: [],
    sessionGame: {
      id: `${id}-game`,
      patientSessionId: id,
      gameId: options.gameId === undefined ? 'game-1' : options.gameId,
      gameTitle: options.title ?? 'Plank Object Catcher',
      gameKey: 'PlankObjectCatcher',
      deviceId: 'device-1',
      startedAt,
      endedAt,
      endReason: (status === 'COMPLETED' ? 'STOPPED' : 'INTERRUPTED') as
        | 'STOPPED'
        | 'INTERRUPTED'
        | 'TIMED_OUT',
      runs: options.runs ?? [gameRunFixture(1), gameRunFixture(2)],
    },
  } as ExtendedPatientSession
}
