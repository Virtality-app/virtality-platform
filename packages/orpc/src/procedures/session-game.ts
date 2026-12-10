import { ORPCError } from '@orpc/server'

export const GAME_SESSION_END_REASONS = ['STOPPED', 'INTERRUPTED'] as const

export type GameSessionEndReason = (typeof GAME_SESSION_END_REASONS)[number]

/** What the headset reports for one Game Run (`onRoundEnd`), as the console forwards it. */
export type GameRunInput = {
  runNumber: number
  score: number
  level: number
  bestCombo: number
  cubesPlaced: number
  bombsDefused: number
  bombsExploded: number
  runSec: number
  plankSec: number
  cutShort: boolean
}

type PublishedGame = {
  id: string
  gameKey: string
  title: string
  state: 'Draft' | 'Published' | 'Unpublished'
}

type StartGameDelegates<TPatientSession> = {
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
    create: (args: {
      data: {
        id: string
        patientId: string
        kind: 'GAME'
        status: 'ACTIVE'
        sessionGame: {
          create: { gameId: string; gameTitle: string; gameKey: string }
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

/**
 * Opens a Game Session once the headset confirms the game has loaded
 * (`onGameLoadAck`). The game's title and Game ID are copied onto the session
 * so its history survives the game leaving the catalog. Starting with the
 * same session id again returns the session already open, so a repeated ack
 * adds nothing.
 */
export async function startGamePatientSession<TPatientSession>(
  deps: StartGameDelegates<TPatientSession>,
  userId: string,
  input: { id: string; patientId: string; gameId: string },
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

  const existing = await deps.patientSession.findFirst({
    where: {
      id: input.id,
      patientId: patient.id,
      kind: 'GAME',
      deletedAt: null,
    },
    include: { sessionGame: true },
  })
  if (existing) {
    return { session: existing, gameKey: game.gameKey, alreadyStarted: true }
  }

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
        },
      },
    },
    include: { sessionGame: true },
  })

  return { session, gameKey: game.gameKey, alreadyStarted: false }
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

type RecordRunDelegates<TRun> = {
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
 * none (`created` is false then). A session that has ended takes no more
 * runs.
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
  const session = await deps.patientSession.findFirst({
    where: { id: input.sessionId, deletedAt: null, patient: { userId } },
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

type EndGameDelegates<TSession extends FoundGameSession> = {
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
 * Ends a Game Session: the physio unloaded the game (STOPPED) or the headset
 * was lost (INTERRUPTED). A lost headset leaves it INTERRUPTED with no
 * completion time, like an exercise session; an unload completes it.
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
  const session = await deps.patientSession.findFirst({
    where: { id: input.sessionId, deletedAt: null, patient: { userId } },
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
