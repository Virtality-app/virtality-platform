import { describe, expect, it, vi } from 'vitest'
import {
  endGamePatientSession,
  findOpenGameSessionsOnDevice,
  recordGameRun,
  startGamePatientSession,
  type GameRunInput,
} from './session-game.ts'

const game: {
  id: string
  gameKey: string
  title: string
  state: 'Draft' | 'Published' | 'Unpublished'
} = {
  id: 'game-1',
  gameKey: 'PlankObjectCatcher',
  title: 'Plank Object Catcher',
  state: 'Published',
}

function startDeps({
  patientFound = true,
  catalogGame = game as typeof game | null,
  canLaunchVr = true,
  existingSession = null as unknown,
  idTakenByOther = false,
  createError = null as unknown,
}: {
  patientFound?: boolean
  catalogGame?: typeof game | null
  canLaunchVr?: boolean
  existingSession?: unknown
  idTakenByOther?: boolean
  createError?: unknown
} = {}) {
  return {
    patient: {
      findFirst: vi
        .fn()
        .mockResolvedValue(patientFound ? { id: 'patient-1' } : null),
    },
    game: { findUnique: vi.fn().mockResolvedValue(catalogGame) },
    patientSession: {
      findFirst: vi.fn().mockResolvedValue(existingSession),
      findUnique: vi
        .fn()
        .mockResolvedValue(idTakenByOther ? { id: 'session-1' } : null),
      create: vi.fn().mockImplementation(async ({ data }) => {
        if (createError) throw createError
        return { id: data.id, sessionGame: { ...data.sessionGame.create } }
      }),
    },
    canLaunchVr: vi.fn().mockResolvedValue(canLaunchVr),
  }
}

const startInput = {
  id: 'session-1',
  patientId: 'patient-1',
  gameId: 'game-1',
}

describe('startGamePatientSession', () => {
  it('opens an active game session with a snapshot of the game', async () => {
    const deps = startDeps()

    const result = await startGamePatientSession(deps, 'user-1', startInput)

    expect(deps.patient.findFirst).toHaveBeenCalledWith({
      where: { id: 'patient-1', userId: 'user-1', deletedAt: null },
      select: { id: true },
    })
    expect(deps.patientSession.create).toHaveBeenCalledWith({
      data: {
        id: 'session-1',
        patientId: 'patient-1',
        kind: 'GAME',
        status: 'ACTIVE',
        sessionGame: {
          create: {
            gameId: 'game-1',
            gameTitle: 'Plank Object Catcher',
            gameKey: 'PlankObjectCatcher',
            deviceId: null,
          },
        },
      },
      include: { sessionGame: true },
    })
    expect(result).toMatchObject({
      gameKey: 'PlankObjectCatcher',
      alreadyStarted: false,
    })
  })

  it('stores the headset the game runs on', async () => {
    const deps = startDeps()

    await startGamePatientSession(deps, 'user-1', {
      ...startInput,
      deviceId: 'device-1',
    })

    expect(
      deps.patientSession.create.mock.calls[0]![0].data.sessionGame.create,
    ).toMatchObject({ deviceId: 'device-1' })
  })

  it('refuses a patient the caller does not own, before anything else', async () => {
    const deps = startDeps({ patientFound: false })

    await expect(
      startGamePatientSession(deps, 'user-1', startInput),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' })
    expect(deps.game.findUnique).not.toHaveBeenCalled()
    expect(deps.canLaunchVr).not.toHaveBeenCalled()
    expect(deps.patientSession.create).not.toHaveBeenCalled()
  })

  it('refuses a game that is not in the catalog', async () => {
    const deps = startDeps({ catalogGame: null })

    await expect(
      startGamePatientSession(deps, 'user-1', startInput),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' })
    expect(deps.patientSession.create).not.toHaveBeenCalled()
  })

  it.each(['Draft', 'Unpublished'] as const)(
    'refuses a %s game',
    async (state) => {
      const deps = startDeps({ catalogGame: { ...game, state } })

      await expect(
        startGamePatientSession(deps, 'user-1', startInput),
      ).rejects.toMatchObject({ code: 'BAD_REQUEST' })
      expect(deps.patientSession.create).not.toHaveBeenCalled()
    },
  )

  it('refuses a clinician whose VR access has expired', async () => {
    const deps = startDeps({ canLaunchVr: false })

    await expect(
      startGamePatientSession(deps, 'user-1', startInput),
    ).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: expect.stringContaining('VR access'),
    })
    expect(deps.patientSession.create).not.toHaveBeenCalled()
  })

  it('returns the session already open before any gate runs', async () => {
    const existing = {
      id: 'session-1',
      sessionGame: { gameKey: 'PlankObjectCatcher' },
    }
    const deps = startDeps({
      existingSession: existing,
      catalogGame: { ...game, state: 'Unpublished' },
      canLaunchVr: false,
    })

    const result = await startGamePatientSession(deps, 'user-1', startInput)

    expect(result.session).toBe(existing)
    expect(result.alreadyStarted).toBe(true)
    expect(result.gameKey).toBe('PlankObjectCatcher')
    expect(deps.game.findUnique).not.toHaveBeenCalled()
    expect(deps.canLaunchVr).not.toHaveBeenCalled()
    expect(deps.patientSession.create).not.toHaveBeenCalled()
  })

  it('refuses an id that belongs to another session with CONFLICT', async () => {
    const deps = startDeps({ idTakenByOther: true })

    await expect(
      startGamePatientSession(deps, 'user-1', startInput),
    ).rejects.toMatchObject({ code: 'CONFLICT' })
    expect(deps.patientSession.create).not.toHaveBeenCalled()
  })

  it('treats a lost insert race as the retry it is', async () => {
    const existing = {
      id: 'session-1',
      sessionGame: { gameKey: 'PlankObjectCatcher' },
    }
    const deps = startDeps({ createError: { code: 'P2002' } })
    deps.patientSession.findFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(existing)

    const result = await startGamePatientSession(deps, 'user-1', startInput)

    expect(result).toMatchObject({ alreadyStarted: true })
  })

  it('answers CONFLICT when the insert race was lost to someone else', async () => {
    const deps = startDeps({ createError: { code: 'P2002' } })

    await expect(
      startGamePatientSession(deps, 'user-1', startInput),
    ).rejects.toMatchObject({ code: 'CONFLICT' })
  })
})

const startedAt = new Date('2026-12-10T10:00:00.000Z')
const now = new Date('2026-12-10T10:12:30.000Z')

type SessionOverrides = {
  status?: string
  kind?: string
  hasGame?: boolean
  endedAt?: Date | null
  runIds?: string[]
}

function foundSession(overrides: SessionOverrides = {}) {
  return {
    id: 'session-1',
    status: overrides.status ?? 'ACTIVE',
    kind: overrides.kind ?? 'GAME',
    sessionGame:
      overrides.hasGame === false
        ? null
        : {
            id: 'session-game-1',
            gameKey: 'PlankObjectCatcher',
            startedAt,
            endedAt: overrides.endedAt ?? null,
            runs: (overrides.runIds ?? []).map((id) => ({ id })),
          },
  }
}

const run: GameRunInput = {
  runNumber: 1,
  score: 120,
  level: 3,
  bestCombo: 7,
  cubesPlaced: 20,
  bombsDefused: 4,
  bombsExploded: 1,
  runSec: 90.5,
  plankSec: 61.25,
  cutShort: false,
}

function runDeps(
  session: ReturnType<typeof foundSession> | null,
  existingRun: { id: string } | null = null,
) {
  return {
    lockSession: vi.fn().mockResolvedValue(undefined),
    patientSession: { findFirst: vi.fn().mockResolvedValue(session) },
    gameRun: {
      findFirst: vi.fn().mockResolvedValue(existingRun),
      upsert: vi
        .fn()
        .mockImplementation(async ({ create }) => ({ id: 'run-1', ...create })),
    },
  }
}

describe('recordGameRun', () => {
  it('checks ownership, then takes the session lock, then re-reads', async () => {
    const deps = runDeps(foundSession())

    await recordGameRun(deps, 'user-1', { sessionId: 'session-1', run })

    const [ownerCheck, reread] =
      deps.patientSession.findFirst.mock.invocationCallOrder
    expect(deps.lockSession).toHaveBeenCalledWith('session-1')
    expect(ownerCheck).toBeLessThan(
      deps.lockSession.mock.invocationCallOrder[0]!,
    )
    expect(deps.lockSession.mock.invocationCallOrder[0]).toBeLessThan(reread!)
  })

  it('upserts the run by session and run number', async () => {
    const deps = runDeps(foundSession())

    const result = await recordGameRun(deps, 'user-1', {
      sessionId: 'session-1',
      run,
    })

    expect(deps.patientSession.findFirst).toHaveBeenCalledWith({
      where: {
        id: 'session-1',
        deletedAt: null,
        patient: { userId: 'user-1' },
      },
      include: { sessionGame: { include: { runs: { select: { id: true } } } } },
    })
    const { runNumber, ...figures } = run
    expect(deps.gameRun.upsert).toHaveBeenCalledWith({
      where: {
        sessionGameId_runNumber: { sessionGameId: 'session-game-1', runNumber },
      },
      create: { sessionGameId: 'session-game-1', runNumber, ...figures },
      update: figures,
    })
    expect(result.created).toBe(true)
    expect(result.gameKey).toBe('PlankObjectCatcher')
  })

  it('reports a re-sent run as not created, so it is saved once', async () => {
    const deps = runDeps(foundSession(), { id: 'run-1' })

    const result = await recordGameRun(deps, 'user-1', {
      sessionId: 'session-1',
      run,
    })

    expect(result.created).toBe(false)
    expect(deps.gameRun.upsert).toHaveBeenCalledTimes(1)
  })

  it('keeps a cut-short run as reported', async () => {
    const deps = runDeps(foundSession())

    await recordGameRun(deps, 'user-1', {
      sessionId: 'session-1',
      run: { ...run, cutShort: true },
    })

    expect(deps.gameRun.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ cutShort: true }),
      }),
    )
  })

  it('refuses a session the caller does not own or that does not exist', async () => {
    const deps = runDeps(null)

    await expect(
      recordGameRun(deps, 'user-1', { sessionId: 'session-1', run }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' })
    expect(deps.lockSession).not.toHaveBeenCalled()
    expect(deps.gameRun.upsert).not.toHaveBeenCalled()
  })

  it.each([
    ['an exercise session', { kind: 'EXERCISE' }],
    ['a session without its game row', { hasGame: false }],
    ['a session that already ended', { status: 'COMPLETED' }],
    ['an interrupted session', { status: 'INTERRUPTED' }],
    ['a session with an end time', { endedAt: now }],
  ])('refuses a run for %s', async (_label, overrides) => {
    const deps = runDeps(foundSession(overrides))

    await expect(
      recordGameRun(deps, 'user-1', { sessionId: 'session-1', run }),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' })
    expect(deps.gameRun.upsert).not.toHaveBeenCalled()
  })
})

function endDeps(session: ReturnType<typeof foundSession> | null) {
  return {
    lockSession: vi.fn().mockResolvedValue(undefined),
    patientSession: {
      findFirst: vi.fn().mockResolvedValue(session),
      update: vi
        .fn()
        .mockImplementation(async ({ data }) => ({ id: 'session-1', ...data })),
    },
  }
}

describe('endGamePatientSession', () => {
  it('checks ownership, then takes the session lock, then re-reads', async () => {
    const deps = endDeps(foundSession())

    await endGamePatientSession(
      deps,
      'user-1',
      { sessionId: 'session-1', endReason: 'STOPPED' },
      now,
    )

    const [ownerCheck, reread] =
      deps.patientSession.findFirst.mock.invocationCallOrder
    expect(deps.lockSession).toHaveBeenCalledWith('session-1')
    expect(ownerCheck).toBeLessThan(
      deps.lockSession.mock.invocationCallOrder[0]!,
    )
    expect(deps.lockSession.mock.invocationCallOrder[0]).toBeLessThan(reread!)
  })

  it('lets only the first of two ends write, as the lock serialises them', async () => {
    // What the database holds after the first end commits.
    let stored = foundSession()
    const deps = {
      lockSession: vi.fn().mockResolvedValue(undefined),
      patientSession: {
        findFirst: vi.fn().mockImplementation(async () => stored),
        update: vi.fn().mockImplementation(async ({ data }) => {
          stored = foundSession({
            status: data.status,
            endedAt: data.sessionGame.update.endedAt,
          })
          return stored
        }),
      },
    }

    const first = await endGamePatientSession(
      deps,
      'user-1',
      { sessionId: 'session-1', endReason: 'STOPPED' },
      now,
    )
    const second = await endGamePatientSession(
      deps,
      'user-1',
      { sessionId: 'session-1', endReason: 'INTERRUPTED' },
      new Date(now.getTime() + 1000),
    )

    expect(first.alreadyEnded).toBe(false)
    expect(second.alreadyEnded).toBe(true)
    expect(deps.patientSession.update).toHaveBeenCalledTimes(1)
  })

  it('completes the session when the physio unloads the game', async () => {
    const deps = endDeps(foundSession({ runIds: ['run-1', 'run-2'] }))

    const result = await endGamePatientSession(
      deps,
      'user-1',
      { sessionId: 'session-1', endReason: 'STOPPED' },
      now,
    )

    expect(deps.patientSession.update).toHaveBeenCalledWith({
      where: { id: 'session-1' },
      data: {
        status: 'COMPLETED',
        completedAt: now,
        sessionGame: { update: { endedAt: now, endReason: 'STOPPED' } },
      },
      include: {
        sessionGame: { include: { runs: { orderBy: { runNumber: 'asc' } } } },
      },
    })
    expect(result).toMatchObject({
      gameKey: 'PlankObjectCatcher',
      runCount: 2,
      durationSec: 12 * 60 + 30,
      alreadyEnded: false,
    })
  })

  it('completes the session when the headset unloads it for inactivity', async () => {
    const deps = endDeps(foundSession())

    await endGamePatientSession(
      deps,
      'user-1',
      { sessionId: 'session-1', endReason: 'TIMED_OUT' },
      now,
    )

    expect(deps.patientSession.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          status: 'COMPLETED',
          completedAt: now,
          sessionGame: { update: { endedAt: now, endReason: 'TIMED_OUT' } },
        },
      }),
    )
  })

  it('keeps a session with no runs and counts zero runs', async () => {
    const deps = endDeps(foundSession())

    const result = await endGamePatientSession(
      deps,
      'user-1',
      { sessionId: 'session-1', endReason: 'STOPPED' },
      now,
    )

    expect(result.runCount).toBe(0)
    expect(deps.patientSession.update).toHaveBeenCalledTimes(1)
  })

  it('marks the session interrupted without a completion time when the headset is lost', async () => {
    const deps = endDeps(foundSession())

    await endGamePatientSession(
      deps,
      'user-1',
      { sessionId: 'session-1', endReason: 'INTERRUPTED' },
      now,
    )

    expect(deps.patientSession.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          status: 'INTERRUPTED',
          sessionGame: {
            update: { endedAt: now, endReason: 'INTERRUPTED' },
          },
        },
      }),
    )
  })

  it('changes nothing when the session already ended', async () => {
    const ended = new Date('2026-12-10T10:05:00.000Z')
    const deps = endDeps(
      foundSession({ status: 'COMPLETED', endedAt: ended, runIds: ['run-1'] }),
    )

    const result = await endGamePatientSession(
      deps,
      'user-1',
      { sessionId: 'session-1', endReason: 'INTERRUPTED' },
      now,
    )

    expect(deps.patientSession.update).not.toHaveBeenCalled()
    expect(result).toMatchObject({
      alreadyEnded: true,
      runCount: 1,
      durationSec: 300,
    })
  })

  it('refuses a session the caller does not own or that does not exist', async () => {
    const deps = endDeps(null)

    await expect(
      endGamePatientSession(
        deps,
        'user-1',
        { sessionId: 'session-1', endReason: 'STOPPED' },
        now,
      ),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' })
    expect(deps.lockSession).not.toHaveBeenCalled()
  })

  it.each([
    ['an exercise session', { kind: 'EXERCISE' }],
    ['a session without its game row', { hasGame: false }],
  ])('refuses %s', async (_label, overrides) => {
    const deps = endDeps(foundSession(overrides))

    await expect(
      endGamePatientSession(
        deps,
        'user-1',
        { sessionId: 'session-1', endReason: 'STOPPED' },
        now,
      ),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' })
    expect(deps.patientSession.update).not.toHaveBeenCalled()
  })
})

describe('findOpenGameSessionsOnDevice', () => {
  it("asks for the caller's open game sessions on the headset, newest first", async () => {
    const open = [
      { id: 'session-2', patientId: 'patient-1', sessionGame: null },
    ]
    const deps = {
      patientSession: { findMany: vi.fn().mockResolvedValue(open) },
    }

    const result = await findOpenGameSessionsOnDevice(deps, 'user-1', {
      deviceId: 'device-1',
    })

    expect(result).toBe(open)
    const args = deps.patientSession.findMany.mock.calls[0]![0]
    expect(args.where).toEqual({
      kind: 'GAME',
      status: 'ACTIVE',
      deletedAt: null,
      patient: { userId: 'user-1' },
      sessionGame: { is: { deviceId: 'device-1', endedAt: null } },
    })
    expect(args.orderBy).toEqual({ createdAt: 'desc' })
  })
})
