import { ORPCError } from '@orpc/server'
import type { GameState } from '@virtality/db'
import type { GameRunEndPayload } from '@virtality/shared/types'
import { ownedSessionWhere } from './caller-scope.ts'

export const GAME_SESSION_END_REASONS = [
  'STOPPED',
  'INTERRUPTED',
  'TIMED_OUT',
] as const

export type GameSessionEndReason = (typeof GAME_SESSION_END_REASONS)[number]

/** What the headset reports for one Game Run (`onRoundEnd`), as the console forwards it. */
export type GameRunInput = GameRunEndPayload

type PublishedGame = {
  id: string
  gameKey: string
  title: string
  state: GameState
}

type ExistingGameSession = {
  id: string
  patientId: string
  sessionGame: { gameKey: string } | null
}

type StartGameDelegates<TPatientSession extends ExistingGameSession> = {
  patient: {
    findFirst: (args: {
      where: { id: string; userId: string; deletedAt: null }
      select: { id: true }
    }) => Promise<{ id: string } | null>
  }
  game: {
    findUnique: (args: {
      where: { id: string }
      select: { id: true; gameKey: true; title: true; state: true }
    }) => Promise<PublishedGame | null>
  }
  patientSession: {
    findFirst: (args: {
      where: { id: string; patientId: string; kind: 'GAME'; deletedAt: null }
      include: { sessionGame: true }
    }) => Promise<TPatientSession | null>
    findUnique: (args: {
      where: { id: string }
      select: { id: true }
    }) => Promise<{ id: string } | null>
    create: (args: {
      data: {
        id: string
        patientId: string
        kind: 'GAME'
        status: 'ACTIVE'
        sessionGame: {
          create: {
            gameId: string
            gameTitle: string
            gameKey: string
            deviceId: string | null
          }
        }
      }
      include: { sessionGame: true }
    }) => Promise<TPatientSession>
  }
  /**
   * Whether this clinician may launch VR right now. The console gates the
   * Load button on `canLaunchVr`; this is the same rule, checked where it
   * cannot be skipped.
   */
  canLaunchVr: () => Promise<boolean>
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: unknown }).code === 'P2002'
  )
}

/**
 * Opens a Game Session once the headset confirms the game has loaded
 * (`onGameLoadAck`). The game's title and Game ID are copied onto the session
 * so its history survives the game leaving the catalog. `deviceId` is the
 * headset it runs on, so a reloaded console can find the session again.
 *
 * Starting again with an id that is already this patient's game session
 * returns that session before any gate runs, so a retry cannot fail on a
 * game that has since been unpublished or on access that has since expired.
 * An id that belongs to anything else is a CONFLICT.
 */
export async function startGamePatientSession<
  TPatientSession extends ExistingGameSession,
>(
  deps: StartGameDelegates<TPatientSession>,
  userId: string,
  input: { id: string; patientId: string; gameId: string; deviceId?: string },
): Promise<{
  session: TPatientSession
  gameKey: string
  alreadyStarted: boolean
}> {
  const patient = await deps.patient.findFirst({
    where: { id: input.patientId, userId, deletedAt: null },
    select: { id: true },
  })
  if (!patient) {
    throw new ORPCError('NOT_FOUND', { message: 'Patient not found' })
  }

  const findOwnGameSession = () =>
    deps.patientSession.findFirst({
      where: {
        id: input.id,
        patientId: patient.id,
        kind: 'GAME',
        deletedAt: null,
      },
      include: { sessionGame: true },
    })
  const alreadyStarted = (session: TPatientSession) => ({
    session,
    gameKey: session.sessionGame?.gameKey ?? '',
    alreadyStarted: true,
  })

  const existing = await findOwnGameSession()
  if (existing) return alreadyStarted(existing)

  // The id is taken by something that is not this patient's game session.
  const taken = await deps.patientSession.findUnique({
    where: { id: input.id },
    select: { id: true },
  })
  if (taken) {
    throw new ORPCError('CONFLICT', {
      message: 'This session id is already in use',
    })
  }

  const game = await deps.game.findUnique({
    where: { id: input.gameId },
    select: { id: true, gameKey: true, title: true, state: true },
  })
  if (!game) {
    throw new ORPCError('NOT_FOUND', { message: 'Game not found' })
  }
  if (game.state !== 'Published') {
    throw new ORPCError('BAD_REQUEST', {
      message: 'This game is not available',
    })
  }

  if (!(await deps.canLaunchVr())) {
    throw new ORPCError('FORBIDDEN', {
      message: 'Your VR access has expired. Renew it to load a game.',
    })
  }

  try {
    const session = await deps.patientSession.create({
      data: {
        id: input.id,
        patientId: patient.id,
        kind: 'GAME',
        status: 'ACTIVE',
        sessionGame: {
          create: {
            gameId: game.id,
            gameTitle: game.title,
            gameKey: game.gameKey,
            deviceId: input.deviceId ?? null,
          },
        },
      },
      include: { sessionGame: true },
    })
    return { session, gameKey: game.gameKey, alreadyStarted: false }
  } catch (error) {
    if (!isUniqueViolation(error)) throw error
    // A concurrent start with the same id won the insert.
    const raced = await findOwnGameSession()
    if (raced) return alreadyStarted(raced)
    throw new ORPCError('CONFLICT', {
      message: 'This session id is already in use',
    })
  }
}

type FoundGameSession = {
  id: string
  status: string
  kind: string
  sessionGame: {
    id: string
    gameKey: string
    startedAt: Date
    endedAt: Date | null
    runs: { id: string }[]
  } | null
}

type FindGameSessionArgs = {
  where: { id: string; deletedAt: null; patient: { userId: string } }
  include: { sessionGame: { include: { runs: { select: { id: true } } } } }
}

const findGameSessionInclude = {
  sessionGame: { include: { runs: { select: { id: true as const } } } },
}

const endGameInclude = {
  sessionGame: {
    include: { runs: { orderBy: { runNumber: 'asc' as const } } },
  },
}

function assertGameSession(
  session: FoundGameSession | null,
): asserts session is FoundGameSession & {
  sessionGame: NonNullable<FoundGameSession['sessionGame']>
} {
  if (!session) {
    throw new ORPCError('NOT_FOUND', { message: 'Patient session not found' })
  }
  if (session.kind !== 'GAME' || !session.sessionGame) {
    throw new ORPCError('BAD_REQUEST', {
      message: 'Only a game session can do this',
    })
  }
}

/**
 * Recording a run and ending a session both read the session's state and then
 * write. Run inside one transaction, with `lockSession` taking the session
 * row's lock once ownership is confirmed (`SELECT … FOR UPDATE`), they happen one at a time per
 * session: a run committed before the end is counted in the run count, a run
 * that arrives after the end is refused, and of two ends the first wins.
 */
type SessionLock = {
  lockSession: (sessionId: string) => Promise<void>
}

type RecordRunDelegates<TRun> = SessionLock & {
  patientSession: {
    findFirst: (args: FindGameSessionArgs) => Promise<FoundGameSession | null>
  }
  gameRun: {
    findFirst: (args: {
      where: { sessionGameId: string; runNumber: number }
      select: { id: true }
    }) => Promise<{ id: string } | null>
    upsert: (args: {
      where: {
        sessionGameId_runNumber: { sessionGameId: string; runNumber: number }
      }
      create: GameRunInput & { sessionGameId: string }
      update: Omit<GameRunInput, 'runNumber'>
    }) => Promise<TRun>
  }
}

/**
 * Saves one Game Run as the headset reported it. The session and run number
 * make the run unique, so a re-sent `onRoundEnd` updates the row and adds
 * none (`created` is false then; the session lock makes that answer exact).
 * A session that has ended takes no more runs.
 */
export async function recordGameRun<TRun>(
  deps: RecordRunDelegates<TRun>,
  userId: string,
  input: { sessionId: string; run: GameRunInput },
): Promise<{
  run: TRun
  created: boolean
  gameKey: string
  sessionGameId: string
}> {
  const where = {
    id: input.sessionId,
    deletedAt: null,
    ...ownedSessionWhere(userId),
  }
  // Ownership first, without the lock: only the owner may queue on the row.
  assertGameSession(
    await deps.patientSession.findFirst({
      where,
      include: findGameSessionInclude,
    }),
  )
  await deps.lockSession(input.sessionId)
  const session = await deps.patientSession.findFirst({
    where,
    include: findGameSessionInclude,
  })
  assertGameSession(session)

  if (session.status !== 'ACTIVE' || session.sessionGame.endedAt) {
    throw new ORPCError('BAD_REQUEST', {
      message: 'This game session has already ended',
    })
  }

  const sessionGameId = session.sessionGame.id
  const existing = await deps.gameRun.findFirst({
    where: { sessionGameId, runNumber: input.run.runNumber },
    select: { id: true },
  })
  const { runNumber, ...figures } = input.run
  const run = await deps.gameRun.upsert({
    where: { sessionGameId_runNumber: { sessionGameId, runNumber } },
    create: { sessionGameId, runNumber, ...figures },
    update: figures,
  })

  return {
    run,
    created: existing === null,
    gameKey: session.sessionGame.gameKey,
    sessionGameId,
  }
}

type EndGameInclude = typeof endGameInclude

type EndGameDelegates<TSession extends FoundGameSession> = SessionLock & {
  patientSession: {
    findFirst: (args: {
      where: { id: string; deletedAt: null; patient: { userId: string } }
      include: EndGameInclude
    }) => Promise<TSession | null>
    update: (args: {
      where: { id: string }
      data: {
        status: 'COMPLETED' | 'INTERRUPTED'
        completedAt?: Date
        sessionGame: {
          update: { endedAt: Date; endReason: GameSessionEndReason }
        }
      }
      include: EndGameInclude
    }) => Promise<TSession>
  }
}

/**
 * Ends a Game Session: the physio unloaded the game (STOPPED), the headset
 * was lost (INTERRUPTED), or the headset unloaded it because the patient was
 * inactive (TIMED_OUT). A lost headset leaves it INTERRUPTED with no
 * completion time, like an exercise session; the other two complete it.
 * `endedAt` is set either way. Ending a session that already ended changes
 * nothing and reports `alreadyEnded`, so a repeated ack or a late disconnect
 * cannot overwrite how it ended.
 */
export async function endGamePatientSession<TSession extends FoundGameSession>(
  deps: EndGameDelegates<TSession>,
  userId: string,
  input: { sessionId: string; endReason: GameSessionEndReason },
  now: Date = new Date(),
): Promise<{
  session: TSession
  gameKey: string
  runCount: number
  durationSec: number
  alreadyEnded: boolean
}> {
  const where = {
    id: input.sessionId,
    deletedAt: null,
    ...ownedSessionWhere(userId),
  }
  // Ownership first, without the lock: only the owner may queue on the row.
  assertGameSession(
    await deps.patientSession.findFirst({ where, include: endGameInclude }),
  )
  await deps.lockSession(input.sessionId)
  const session = await deps.patientSession.findFirst({
    where,
    include: endGameInclude,
  })
  assertGameSession(session)

  const game = session.sessionGame
  const runCount = game.runs.length
  const endedAt = game.endedAt ?? now
  const durationSec = Math.max(
    0,
    Math.round((endedAt.getTime() - game.startedAt.getTime()) / 1000),
  )

  if (session.status !== 'ACTIVE' || game.endedAt) {
    return {
      session,
      gameKey: game.gameKey,
      runCount,
      durationSec,
      alreadyEnded: true,
    }
  }

  const interrupted = input.endReason === 'INTERRUPTED'
  const updated = await deps.patientSession.update({
    where: { id: session.id },
    data: {
      status: interrupted ? 'INTERRUPTED' : 'COMPLETED',
      ...(interrupted ? {} : { completedAt: now }),
      sessionGame: {
        update: { endedAt: now, endReason: input.endReason },
      },
    },
    include: endGameInclude,
  })

  return {
    session: updated,
    gameKey: game.gameKey,
    runCount,
    durationSec,
    alreadyEnded: false,
  }
}

/** An open Game Session as a reloaded console needs it to pick it back up. */
export type OpenGameSession = {
  id: string
  patientId: string
  sessionGame: {
    gameId: string | null
    gameKey: string
    gameTitle: string
    startedAt: Date
    runs: GameRunInput[]
  } | null
}

type OpenGameSessionDelegates<TSession extends OpenGameSession> = {
  patientSession: {
    findMany: (args: {
      where: {
        kind: 'GAME'
        status: 'ACTIVE'
        deletedAt: null
        patient: { userId: string }
        sessionGame: { is: { deviceId: string; endedAt: null } }
      }
      orderBy: { createdAt: 'desc' }
      select: typeof openGameSessionSelect
    }) => Promise<TSession[]>
  }
}

const gameRunSelect = {
  runNumber: true,
  score: true,
  level: true,
  bestCombo: true,
  cubesPlaced: true,
  bombsDefused: true,
  bombsExploded: true,
  runSec: true,
  plankSec: true,
  cutShort: true,
} as const

const openGameSessionSelect = {
  id: true,
  patientId: true,
  sessionGame: {
    select: {
      gameId: true,
      gameKey: true,
      gameTitle: true,
      startedAt: true,
      runs: { orderBy: { runNumber: 'asc' }, select: gameRunSelect },
    },
  },
} as const

/**
 * The caller's Game Sessions still open on a headset, newest first. Normally
 * there is at most one; more means a console went away without closing them.
 * The console compares them with what the headset says is loaded
 * (`onGameState`) and the headset wins: it picks up the newest one if the
 * game matches and closes the rest.
 */
export async function findOpenGameSessionsOnDevice<
  TSession extends OpenGameSession,
>(
  deps: OpenGameSessionDelegates<TSession>,
  userId: string,
  input: { deviceId: string },
): Promise<TSession[]> {
  return deps.patientSession.findMany({
    where: {
      kind: 'GAME',
      status: 'ACTIVE',
      deletedAt: null,
      ...ownedSessionWhere(userId),
      sessionGame: { is: { deviceId: input.deviceId, endedAt: null } },
    },
    orderBy: { createdAt: 'desc' },
    select: openGameSessionSelect,
  })
}
