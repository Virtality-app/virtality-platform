import { call } from '@orpc/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const logger = vi.hoisted(() => ({
  debug: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
  child: vi.fn(),
}))

vi.mock('@virtality/shared/observability', () => ({
  createAppLogger: () => logger,
}))

const { patientSession } = await import('./patient-session.ts')

const ACTIVE_SESSION = {
  id: 'session-1',
  status: 'ACTIVE',
  sourceReusableProgramId: null,
  sourceProgramName: null,
  sessionExercise: [
    {
      id: 'row-1',
      exerciseId: 'exercise-1',
      position: 0,
      sets: 3,
      reps: 10,
      restTime: 5,
      holdTime: 1,
      speed: 1,
    },
  ],
}

/** Delegates used inside the transaction, kept apart from the outer ones. */
function createTx(status = 'ACTIVE') {
  return {
    patientSession: {
      findFirst: vi.fn().mockResolvedValue({ ...ACTIVE_SESSION, status }),
      update: vi.fn().mockResolvedValue({
        id: 'session-1',
        status: 'COMPLETED',
        sourceProgramName: null,
        completedAt: new Date('2026-12-14T12:00:00.000Z'),
      }),
    },
    sessionExercise: {
      findMany: vi.fn().mockResolvedValue(ACTIVE_SESSION.sessionExercise),
      deleteMany: vi.fn(),
      createMany: vi.fn(),
      update: vi.fn(),
    },
    reusableProgram: { findFirst: vi.fn(), create: vi.fn(), update: vi.fn() },
    reusableProgramExercise: {
      findMany: vi.fn(),
      deleteMany: vi.fn(),
      createMany: vi.fn(),
      update: vi.fn(),
    },
    patientSessionSupplementalTherapyRel: { createMany: vi.fn() },
  }
}

function contextFor(tx: ReturnType<typeof createTx>) {
  const prisma = {
    patientSession: {
      // requireOwnedSession: the caller owns session-1.
      findMany: vi.fn().mockResolvedValue([{ id: 'session-1' }]),
    },
    $transaction: vi.fn((run: (client: typeof tx) => unknown) => run(tx)),
  }
  return {
    prisma,
    context: {
      prisma,
      user: { id: 'user-1', role: 'user' },
      session: { id: 's1' },
      headers: new Headers(),
    } as never,
  }
}

beforeEach(() => vi.clearAllMocks())

describe('patientSession.complete', () => {
  it('saves the session and its therapies in one transaction', async () => {
    const tx = createTx()
    const { context, prisma } = contextFor(tx)

    await call(
      patientSession.complete,
      {
        id: 'session-1',
        saveChoice: 'FINISH_ONLY',
        notes: 'Private clinical note',
        supplementalTherapies: {
          methods: ['therapy-heat'],
          otherEnabled: false,
        },
      },
      { context },
    )

    expect(prisma.$transaction).toHaveBeenCalledOnce()
    expect(tx.patientSession.update).toHaveBeenCalled()
    expect(
      tx.patientSessionSupplementalTherapyRel.createMany,
    ).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          patientSessionId: 'session-1',
          supplementalTherapyId: 'therapy-heat',
        }),
      ],
    })
    expect(logger.info).toHaveBeenCalledWith('patient_session.completed', {
      patientSessionId: 'session-1',
      userId: 'user-1',
      saveChoice: 'FINISH_ONLY',
      exerciseCount: undefined,
      therapyCount: 1,
      otherTherapy: false,
      hasNotes: true,
    })
    // The note itself never reaches the logs.
    expect(JSON.stringify(logger.info.mock.calls)).not.toContain(
      'Private clinical note',
    )
  })

  it('logs a retry of a completed session as already completed', async () => {
    const { context } = contextFor(createTx('COMPLETED'))

    await expect(
      call(patientSession.complete, { id: 'session-1' }, { context }),
    ).rejects.toMatchObject({ code: 'CONFLICT' })

    expect(logger.warn).toHaveBeenCalledWith(
      'patient_session.completion.already_completed',
      expect.objectContaining({ patientSessionId: 'session-1' }),
    )
    expect(logger.error).not.toHaveBeenCalled()
  })

  it('logs a broken save as an error with its message', async () => {
    const tx = createTx()
    const dbError = new Error('connection reset')
    dbError.name = 'PrismaClientKnownRequestError'
    tx.patientSessionSupplementalTherapyRel.createMany.mockRejectedValue(
      dbError,
    )
    const { context } = contextFor(tx)

    await expect(
      call(
        patientSession.complete,
        {
          id: 'session-1',
          supplementalTherapies: {
            methods: ['therapy-heat'],
            otherEnabled: false,
          },
        },
        { context },
      ),
    ).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' })

    expect(logger.error).toHaveBeenCalledWith(
      'patient_session.completion.failed',
      expect.objectContaining({
        patientSessionId: 'session-1',
        errorCode: 'INTERNAL_SERVER_ERROR',
        errorName: 'PrismaClientKnownRequestError',
        errorMessage: 'connection reset',
      }),
    )
  })

  it('logs a refused completion as a warning, not an error', async () => {
    const { context } = contextFor(createTx('INTERRUPTED'))

    await expect(
      call(patientSession.complete, { id: 'session-1' }, { context }),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' })

    expect(logger.warn).toHaveBeenCalledWith(
      'patient_session.completion.failed',
      expect.objectContaining({
        errorCode: 'BAD_REQUEST',
        errorMessage: 'Only active sessions can be completed',
      }),
    )
    expect(logger.error).not.toHaveBeenCalled()
  })
})
