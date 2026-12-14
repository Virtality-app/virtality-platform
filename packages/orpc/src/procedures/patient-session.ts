import {
  PatientSessionKindSchema,
  PatientSessionSchema,
  PatientSessionStatusSchema,
  SessionExerciseSchema,
} from '@virtality/db/definitions'
import type { PrismaClient } from '@virtality/db'
import type { SaveChoice } from '@virtality/analytics'
import { SessionCompletionSaveChoice } from '@virtality/shared/utils'
import { PatientSessionSchema as SupplementalTherapiesSchema } from '@virtality/shared/types'
import { ORPCError } from '@orpc/server'
import { authed } from '../middleware/auth.ts'
import { z } from 'zod'
import { completePatientSessionWithSaveChoice } from './session-completion.ts'
import { createPatientSessionFromAck } from './session-start-from-ack.ts'
import { interruptPatientSession } from './session-interruption.ts'
import { syncSessionWorkingCopy } from './session-working-copy.ts'
import {
  IMMERSIVE_SESSION_END_REASONS,
  endImmersivePatientSession,
  startImmersivePatientSession,
} from './session-immersive.ts'
import {
  GAME_SESSION_END_REASONS,
  endGamePatientSession,
  findOpenGameSessionsOnDevice,
  recordGameRun,
  startGamePatientSession,
  type GameSessionEndReason,
} from './session-game.ts'
import { isBillingGateEnforced } from './billing-gate.ts'
import { loadEntitlementStandingForSession } from './entitlement-clock.ts'
import { createAppLogger } from '@virtality/shared/observability'
import {
  ownedSessionWhere,
  requireOwnedPatient,
  requireOwnedSession,
} from './caller-scope.ts'

const patientSessionLogger = createAppLogger({
  serviceName: 'server',
  defaultAttributes: {
    component: 'patient-session',
  },
})

const StartPatientSessionFromAckSchema = z.object({
  session: PatientSessionSchema,
  exercises: z.array(
    SessionExerciseSchema.omit({ patientSessionId: true }).extend({
      patientSessionId: z.string().optional(),
    }),
  ),
  // The socket room the session runs in (the headset's deviceId). Logged, not
  // stored: it is the join key from a patient session to the socket and VR
  // logs of the same room.
  roomCode: z.string().optional(),
})

// A Game Session with its Game Runs in play order, as the console history shows it.
const SESSION_GAME_INCLUDE = {
  include: { runs: { orderBy: { runNumber: 'asc' as const } } },
}

// Only what the console sends. A Prisma filter from the caller could reach
// other clinicians' rows through relations, one yes/no answer at a time.
const ListPatientSessionsSchema = z.strictObject({
  patientId: z.string(),
  statuses: z.array(PatientSessionStatusSchema).optional(),
  kind: PatientSessionKindSchema.optional(),
})

const listPatientSessions = authed
  .route({ path: '/patient-session/list', method: 'GET' })
  .input(ListPatientSessionsSchema)
  .handler(async ({ context, input }) => {
    const { prisma, user } = context
    const patientSessions = await prisma.patientSession.findMany({
      where: {
        patientId: input.patientId,
        ...(input.statuses && { status: { in: input.statuses } }),
        ...(input.kind && { kind: input.kind }),
        deletedAt: null,
        ...ownedSessionWhere(user.id),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        sessionData: true,
        sessionExercise: true,
        sessionImmersiveVideo: true,
        sessionGame: SESSION_GAME_INCLUDE,
      },
    })
    return patientSessions
  })

const ListRecentPatientSessionsSchema = z.object({
  since: z.coerce.date(),
})

// Clinical-history sessions across every patient the clinician owns, for the
// console home dashboard. Day bucketing happens on the client, in the
// clinician's timezone, so this only bounds the window.
const listRecentPatientSessions = authed
  .route({ path: '/patient-session/list-recent', method: 'GET' })
  .input(ListRecentPatientSessionsSchema)
  .handler(async ({ context, input }) => {
    const { prisma, user } = context
    return prisma.patientSession.findMany({
      where: {
        deletedAt: null,
        status: { in: ['COMPLETED', 'INTERRUPTED'] },
        createdAt: { gte: input.since },
        patient: { userId: user.id, deletedAt: null },
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        patientId: true,
        status: true,
        createdAt: true,
        completedAt: true,
        sourceReusableProgramId: true,
        sourceProgramName: true,
        kind: true,
        sessionImmersiveVideo: {
          select: {
            videoTitle: true,
            activity: true,
            startedAt: true,
            endedAt: true,
          },
        },
        sessionGame: {
          select: {
            gameId: true,
            gameTitle: true,
            gameKey: true,
            startedAt: true,
            endedAt: true,
            endReason: true,
            runs: {
              orderBy: { runNumber: 'asc' },
              select: {
                runNumber: true,
                score: true,
                level: true,
                plankSec: true,
                runSec: true,
                cutShort: true,
              },
            },
          },
        },
        patient: { select: { id: true, name: true, image: true } },
      },
    })
  })

const findPatientSession = authed
  .route({ path: '/patient-session/find', method: 'GET' })
  .input(z.strictObject({ id: z.string() }))
  .handler(async ({ context, input }) => {
    const { prisma, user } = context

    const patientSession = await prisma.patientSession.findFirst({
      where: { id: input.id, deletedAt: null, ...ownedSessionWhere(user.id) },
      include: {
        sessionData: true,
        sessionExercise: true,
        sessionImmersiveVideo: true,
        sessionGame: SESSION_GAME_INCLUDE,
      },
    })
    return patientSession
  })

// Session notes are the only field the console edits after a session; the
// rest is written by the session lifecycle procedures below.
const updatePatientSession = authed
  .route({ path: '/patient-session/update', method: 'PUT' })
  .input(PatientSessionSchema.pick({ id: true, notes: true }))
  .handler(async ({ context, input }) => {
    const { prisma, user } = context
    await requireOwnedSession(prisma, user.id, input.id)
    const patientSession = await prisma.patientSession.update({
      where: { id: input.id },
      data: { notes: input.notes },
    })
    return patientSession
  })

const deletePatientSession = authed
  .route({ path: '/patient-session/delete', method: 'DELETE' })
  .input(PatientSessionSchema.pick({ id: true }))
  .handler(async ({ context, input }) => {
    const { prisma, user } = context
    await requireOwnedSession(prisma, user.id, input.id)
    const patientSession = await prisma.patientSession.update({
      where: { id: input.id },
      data: { deletedAt: new Date() },
    })
    return patientSession
  })

const startPatientSessionFromAck = authed
  .route({ path: '/patient-session/start-from-ack', method: 'POST' })
  .input(StartPatientSessionFromAckSchema)
  .handler(async ({ context, input }) => {
    const { prisma } = context
    await requireOwnedPatient(prisma, context.user.id, input.session.patientId)

    const patientSession = await prisma.$transaction(async (tx) =>
      createPatientSessionFromAck(
        {
          patientSession: tx.patientSession,
          sessionExercise: tx.sessionExercise,
        },
        input,
      ),
    )

    patientSessionLogger.info('patient_session.started', {
      patientSessionId: patientSession.id,
      patientId: patientSession.patientId,
      userId: context.user.id,
      roomCode: input.roomCode,
      exerciseCount: input.exercises.length,
      sourceReusableProgramId: patientSession.sourceReusableProgramId,
    })

    const startedAt = new Date().toISOString()
    context.analytics?.capture({
      distinctId: context.user.id,
      event: 'treatment_session_started',
      properties: {
        patient_session_id: patientSession.id,
        patient_id: patientSession.patientId,
        program_source: patientSession.sourceReusableProgramId
          ? 'reusable_program'
          : 'quick_start',
        reusable_program_id:
          patientSession.sourceReusableProgramId ?? undefined,
        exercise_count: input.exercises.length,
      },
      set: { last_treatment_session_at: startedAt },
      setOnce: { first_treatment_session_at: startedAt },
    })

    return patientSession
  })

const SAVE_CHOICE_EVENT_VALUE: Record<SessionCompletionSaveChoice, SaveChoice> =
  {
    [SessionCompletionSaveChoice.FINISH_ONLY]: 'finish_only',
    [SessionCompletionSaveChoice.UPDATE_SOURCE_PROGRAM]:
      'update_source_program',
    [SessionCompletionSaveChoice.SAVE_AS_NEW_PROGRAM]: 'save_as_new_program',
  }

const CompletePatientSessionSchema = z.object({
  id: z.string(),
  saveChoice: z
    .enum([
      SessionCompletionSaveChoice.FINISH_ONLY,
      SessionCompletionSaveChoice.UPDATE_SOURCE_PROGRAM,
      SessionCompletionSaveChoice.SAVE_AS_NEW_PROGRAM,
    ])
    .default(SessionCompletionSaveChoice.FINISH_ONLY),
  newProgramName: z.string().optional(),
  notes: z.string().optional().nullable(),
  exercises: z
    .array(
      SessionExerciseSchema.omit({ patientSessionId: true }).extend({
        patientSessionId: z.string().optional(),
      }),
    )
    .optional(),
  supplementalTherapies: SupplementalTherapiesSchema.optional(),
})

const completePatientSession = authed
  .route({ path: '/patient-session/complete', method: 'POST' })
  .input(CompletePatientSessionSchema)
  .handler(async ({ context, input }) => {
    const { prisma, user } = context
    await requireOwnedSession(prisma, user.id, input.id)

    // Facts about the request only: the notes and therapy text stay out of
    // the logs.
    const logAttributes = {
      patientSessionId: input.id,
      userId: user.id,
      saveChoice: input.saveChoice,
      exerciseCount: input.exercises?.length,
      therapyCount: input.supplementalTherapies?.methods.length,
      otherTherapy: input.supplementalTherapies?.otherEnabled ?? false,
      hasNotes: !!input.notes?.trim(),
    }

    let completedSession: Awaited<
      ReturnType<typeof completePatientSessionWithSaveChoice>
    >
    try {
      // One transaction: the session, its exercise rows, the therapies and
      // any program change are saved together or not at all, so a retry
      // never meets a half-completed session.
      completedSession = await prisma.$transaction((tx) =>
        completePatientSessionWithSaveChoice(
          {
            patientSession: tx.patientSession,
            sessionExercise: tx.sessionExercise,
            reusableProgram: tx.reusableProgram,
            reusableProgramExercise: tx.reusableProgramExercise,
            supplementalTherapyRel: tx.patientSessionSupplementalTherapyRel,
          },
          user.id,
          input,
        ),
      )
    } catch (error) {
      const orpcError = error instanceof ORPCError ? error : undefined
      if (orpcError?.code === 'CONFLICT') {
        patientSessionLogger.warn(
          'patient_session.completion.already_completed',
          logAttributes,
        )
      } else {
        // A refused request (4xx) is a handled state; anything else means the
        // save itself broke.
        const level = orpcError && orpcError.status < 500 ? 'warn' : 'error'
        // The database error behind a 5xx, when there is one.
        const cause =
          orpcError?.cause instanceof Error ? orpcError.cause : error
        patientSessionLogger[level]('patient_session.completion.failed', {
          ...logAttributes,
          errorCode: orpcError?.code,
          errorName: cause instanceof Error ? cause.name : undefined,
          errorMessage: cause instanceof Error ? cause.message : String(cause),
          errorStack: cause instanceof Error ? cause.stack : undefined,
        })
      }
      throw error
    }

    patientSessionLogger.info('patient_session.completed', logAttributes)

    if (context.analytics) {
      const started = await prisma.patientSession.findUnique({
        where: { id: completedSession.id },
        select: {
          createdAt: true,
          _count: { select: { sessionExercise: true } },
        },
      })
      context.analytics.capture({
        distinctId: user.id,
        event: 'treatment_session_completed',
        properties: {
          patient_session_id: completedSession.id,
          save_choice: SAVE_CHOICE_EVENT_VALUE[input.saveChoice],
          exercise_count: started?._count.sessionExercise ?? 0,
          duration_sec:
            started && completedSession.completedAt
              ? Math.round(
                  (completedSession.completedAt.getTime() -
                    started.createdAt.getTime()) /
                    1000,
                )
              : undefined,
        },
      })
    }

    return completedSession
  })

const InterruptPatientSessionSchema = z.object({
  id: z.string(),
})

const interruptSession = authed
  .route({ path: '/patient-session/interrupt', method: 'POST' })
  .input(InterruptPatientSessionSchema)
  .handler(async ({ context, input }) => {
    const { prisma } = context
    await requireOwnedSession(prisma, context.user.id, input.id)

    const result = await interruptPatientSession(
      prisma.patientSession,
      input.id,
    )

    context.analytics?.capture({
      distinctId: context.user.id,
      event: 'treatment_session_interrupted',
      properties: {
        patient_session_id: result.session.id,
        retained_exercise_count: result.retainedExerciseCount,
        retained_progress_count: result.retainedProgressCount,
      },
    })

    return result
  })

const StartImmersiveSessionSchema = z.object({
  id: z.string(),
  patientId: z.string(),
  immersiveVideoId: z.string(),
  // The socket room the video plays in (the headset's deviceId). Logged, not
  // stored, like `startFromAck`.
  roomCode: z.string().optional(),
})

// Starts an Immersive Session once the headset confirms play.
const startImmersiveSession = authed
  .route({ path: '/patient-session/start-immersive', method: 'POST' })
  .input(StartImmersiveSessionSchema)
  .handler(async ({ context, input }) => {
    const { prisma, user } = context

    const { session: patientSession, activity } =
      await startImmersivePatientSession(
        {
          patient: prisma.patient,
          immersiveVideo: prisma.immersiveVideo,
          patientSession: prisma.patientSession,
        },
        user.id,
        input,
      )

    patientSessionLogger.info('patient_session.immersive_started', {
      patientSessionId: patientSession.id,
      patientId: patientSession.patientId,
      userId: user.id,
      roomCode: input.roomCode,
      immersiveVideoId: input.immersiveVideoId,
    })

    context.analytics?.capture({
      distinctId: user.id,
      event: 'immersive_session_started',
      properties: {
        patient_session_id: patientSession.id,
        patient_id: patientSession.patientId,
        video_id: input.immersiveVideoId,
        activity: activity === 'WALKING' ? 'walking' : 'cycling',
      },
    })

    return patientSession
  })

const EndImmersiveSessionSchema = z.object({
  sessionId: z.string(),
  endReason: z.enum(IMMERSIVE_SESSION_END_REASONS),
  lastPositionSec: z.number().int().nonnegative().optional(),
})

const IMMERSIVE_END_REASON_EVENT_VALUE = {
  ENDED: 'ended',
  STOPPED: 'stopped',
  TIME_LIMIT: 'time_limit',
  INTERRUPTED: 'interrupted',
} as const

const endImmersiveSession = authed
  .route({ path: '/patient-session/end-immersive', method: 'POST' })
  .input(EndImmersiveSessionSchema)
  .handler(async ({ context, input }) => {
    const { prisma, user } = context

    const result = await endImmersivePatientSession(
      { patientSession: prisma.patientSession },
      user.id,
      input,
    )

    context.analytics?.capture({
      distinctId: user.id,
      event: 'immersive_session_ended',
      properties: {
        patient_session_id: result.session.id,
        video_id: result.videoId ?? undefined,
        end_reason: IMMERSIVE_END_REASON_EVENT_VALUE[input.endReason],
        duration_sec: result.durationSec,
        watched_sec: input.lastPositionSec,
      },
    })

    return result.session
  })

// Takes the session row's lock for the rest of the transaction, so recording a
// run and ending the session cannot interleave.
const lockPatientSession =
  (tx: Pick<PrismaClient, '$queryRaw'>) => async (sessionId: string) => {
    await tx.$queryRaw`SELECT "id" FROM "PatientSession" WHERE "id" = ${sessionId} FOR UPDATE`
  }

const StartGameSessionSchema = z.object({
  id: z.string(),
  patientId: z.string(),
  /** The Game's catalog id (`game.list` → `id`), not its Game ID. */
  gameId: z.string(),
  // The socket room the game runs in (the headset's deviceId). Stored, so a
  // reloaded console can find the open session on that headset.
  roomCode: z.string().optional(),
})

// Starts a Game Session once the headset confirms the game has loaded
// (`onGameLoadAck`). The paid gate is checked here too, not only in the console.
const startGameSession = authed
  .route({ path: '/patient-session/start-game', method: 'POST' })
  .input(StartGameSessionSchema)
  .handler(async ({ context, input }) => {
    const { prisma, user } = context

    const {
      session: patientSession,
      gameKey,
      alreadyStarted,
    } = await startGamePatientSession(
      {
        patient: prisma.patient,
        game: prisma.game,
        patientSession: prisma.patientSession,
        canLaunchVr: async () => {
          if (!isBillingGateEnforced()) return true
          const standing = await loadEntitlementStandingForSession({
            prisma,
            userId: user.id,
            role: user.role,
            stripeCustomerId: user.stripeCustomerId,
          })
          return standing.canLaunchVr
        },
      },
      user.id,
      { ...input, deviceId: input.roomCode },
    )

    if (!alreadyStarted) {
      patientSessionLogger.info('patient_session.game_started', {
        patientSessionId: patientSession.id,
        patientId: patientSession.patientId,
        userId: user.id,
        roomCode: input.roomCode,
        gameId: input.gameId,
        gameKey,
      })

      context.analytics?.capture({
        distinctId: user.id,
        event: 'game_session_started',
        properties: {
          patient_session_id: patientSession.id,
          patient_id: patientSession.patientId,
          game_id: gameKey,
        },
      })
    }

    return patientSession
  })

const RecordGameRunSchema = z.object({
  sessionId: z.string(),
  run: z.object({
    runNumber: z.number().int().positive(),
    score: z.number().int().nonnegative(),
    level: z.number().int().nonnegative(),
    bestCombo: z.number().int().nonnegative(),
    cubesPlaced: z.number().int().nonnegative(),
    bombsDefused: z.number().int().nonnegative(),
    bombsExploded: z.number().int().nonnegative(),
    runSec: z.number().nonnegative(),
    plankSec: z.number().nonnegative(),
    cutShort: z.boolean(),
  }),
})

// Saves one Game Run from the headset's `onRoundEnd`. Sending the same run
// number again updates it, so a re-sent event adds nothing.
const recordGameRunProcedure = authed
  .route({ path: '/patient-session/record-game-run', method: 'POST' })
  .input(RecordGameRunSchema)
  .handler(async ({ context, input }) => {
    const { prisma, user } = context

    const result = await prisma.$transaction((tx) =>
      recordGameRun(
        {
          patientSession: tx.patientSession,
          gameRun: tx.gameRun,
          lockSession: lockPatientSession(tx),
        },
        user.id,
        input,
      ),
    )

    if (result.created) {
      context.analytics?.capture({
        distinctId: user.id,
        event: 'game_run_ended',
        properties: {
          patient_session_id: input.sessionId,
          game_id: result.gameKey,
          run_number: input.run.runNumber,
          score: input.run.score,
          level: input.run.level,
          plank_sec: input.run.plankSec,
          run_sec: input.run.runSec,
          cut_short: input.run.cutShort,
        },
      })
    }

    return result.run
  })

const EndGameSessionSchema = z.object({
  sessionId: z.string(),
  endReason: z.enum(GAME_SESSION_END_REASONS),
})

const GAME_END_REASON_PROPERTY = {
  STOPPED: 'stopped',
  INTERRUPTED: 'interrupted',
  TIMED_OUT: 'timed_out',
} as const satisfies Record<GameSessionEndReason, string>

// Ends a Game Session: `STOPPED` on `onGameEndAck`, `INTERRUPTED` when the
// headset is lost, `TIMED_OUT` when the headset unloaded it for inactivity.
// Ending a session that already ended changes nothing.
const endGameSession = authed
  .route({ path: '/patient-session/end-game', method: 'POST' })
  .input(EndGameSessionSchema)
  .handler(async ({ context, input }) => {
    const { prisma, user } = context

    const result = await prisma.$transaction((tx) =>
      endGamePatientSession(
        {
          patientSession: tx.patientSession,
          lockSession: lockPatientSession(tx),
        },
        user.id,
        input,
      ),
    )

    if (!result.alreadyEnded) {
      context.analytics?.capture({
        distinctId: user.id,
        event: 'game_session_ended',
        properties: {
          patient_session_id: result.session.id,
          game_id: result.gameKey,
          end_reason: GAME_END_REASON_PROPERTY[input.endReason],
          run_count: result.runCount,
          duration_sec: result.durationSec,
        },
      })
    }

    return result.session
  })

const OpenGameSessionsSchema = z.object({
  /** The headset, which is also its socket room code. */
  deviceId: z.string().min(1),
})

// The caller's Game Sessions still open on a headset, newest first, so a
// reloaded console can reconcile them with what the headset has loaded.
const openGameSessions = authed
  .route({ path: '/patient-session/open-game-sessions', method: 'GET' })
  .input(OpenGameSessionsSchema)
  .handler(async ({ context, input }) => {
    const { prisma, user } = context
    return findOpenGameSessionsOnDevice(
      { patientSession: prisma.patientSession },
      user.id,
      input,
    )
  })

const SyncSessionWorkingCopySchema = z.object({
  id: z.string(),
  exercises: z.array(
    SessionExerciseSchema.omit({ patientSessionId: true }).extend({
      patientSessionId: z.string().optional(),
    }),
  ),
})

const syncWorkingCopy = authed
  .route({ path: '/patient-session/sync-working-copy', method: 'POST' })
  .input(SyncSessionWorkingCopySchema)
  .handler(async ({ context, input }) => {
    const { prisma } = context
    await requireOwnedSession(prisma, context.user.id, input.id)

    return syncSessionWorkingCopy(
      {
        patientSession: prisma.patientSession,
        sessionExercise: prisma.sessionExercise,
      },
      input,
    )
  })

export const patientSession = {
  list: listPatientSessions,
  listRecent: listRecentPatientSessions,
  find: findPatientSession,
  startFromAck: startPatientSessionFromAck,
  update: updatePatientSession,
  delete: deletePatientSession,
  complete: completePatientSession,
  interrupt: interruptSession,
  startImmersive: startImmersiveSession,
  endImmersive: endImmersiveSession,
  startGame: startGameSession,
  recordGameRun: recordGameRunProcedure,
  endGame: endGameSession,
  openGameSessions,
  syncWorkingCopy,
}
