import {
  GAME_EVENT,
  PROGRAM_EVENT,
  VIDEO_DEVICE_STATUS,
  VIDEO_DOWNLOAD_FAILURE_REASON,
  VIDEO_EVENT,
  type ExercisePayload,
  type GameRunEndPayload,
  type GameRunStartPayload,
  type VideoDownloadFailedPayload,
  type VideoDownloadProgressPayload,
  type VideoLibraryStatePayload,
  type VideoPlaybackProgressPayload,
} from '@virtality/shared/types'

export type Emit = { event: string; payload?: unknown }

export type SimulatedHeadset = {
  handle(event: string, payload?: unknown): Emit[]
  tick(now: number): Emit[]
}

export type SimulatedHeadsetOptions = {
  repIntervalMs?: number
  downloadDurationMs?: number
  progressIntervalMs?: number
  /** Leave `videoStop` unanswered, so the console's stop timeout can be checked. */
  ignoreVideoStop?: boolean
  /**
   * Play every video for this many seconds, reporting `videoPlaybackProgress`
   * each second and `videoEnded` at the end. The headset build sends neither
   * yet, so by default the sim doesn't either.
   */
  videoDurationSec?: number
  /** A loaded game: how long after load, or after the last run, the next run starts. */
  gameRunStartDelayMs?: number
  /** A loaded game: how long a run lasts on the game's clock. */
  gameRunDurationMs?: number
}

// ── Timing and sizes (the only place these live) ───────────────────────────

export const REP_INTERVAL_MS = 750
export const DOWNLOAD_DURATION_MS = 10_000
export const PROGRESS_INTERVAL_MS = 500
export const GAME_RUN_START_DELAY_MS = 3_000
export const GAME_RUN_DURATION_MS = 8_000
/** The headset contract allows at most one playback progress report a second. */
export const PLAYBACK_PROGRESS_INTERVAL_MS = 1_000
/** Every simulated bundle reports this size; the console draws from the catalog anyway. */
const VIDEO_SIZE_BYTES = 256 * 1024 * 1024
const FREE_BYTES = 64 * 1024 * 1024 * 1024
/** Ids with this prefix fail as `unavailable`, so the console's failure path needs no setup. */
const FAILING_VIDEO_ID_PREFIX = 'fail-'

// ── Payload framing ────────────────────────────────────────────────────────

/**
 * The console emits object payloads as objects, but a peer that mimics the
 * headset's own convention (ADR 0003) sends JSON text. Accept both.
 */
function parsePayload(payload: unknown): unknown {
  if (typeof payload !== 'string') return payload
  const first = payload.trimStart()[0]
  if (first !== '{' && first !== '[') return payload
  try {
    return JSON.parse(payload)
  } catch {
    return payload
  }
}

/** Headset → console object payloads travel as the JSON text the headset serialised. */
function jsonEmit(event: string, payload: unknown): Emit {
  return { event, payload: JSON.stringify(payload) }
}

const PROGRAM_ACK: Readonly<Record<string, string>> = {
  [PROGRAM_EVENT.Start]: PROGRAM_EVENT.StartAck,
  [PROGRAM_EVENT.Pause]: PROGRAM_EVENT.PauseAck,
  [PROGRAM_EVENT.End]: PROGRAM_EVENT.EndAck,
  [PROGRAM_EVENT.ChangeExercise]: PROGRAM_EVENT.ChangeExerciseAck,
  [PROGRAM_EVENT.SettingsChange]: PROGRAM_EVENT.SettingsChangeAck,
  [PROGRAM_EVENT.WarmupStart]: PROGRAM_EVENT.WarmupStartAck,
  [PROGRAM_EVENT.WarmupEnd]: PROGRAM_EVENT.WarmupEndAck,
  [PROGRAM_EVENT.SittingChange]: PROGRAM_EVENT.SittingChangeAck,
  [PROGRAM_EVENT.CalibrateHeight]: PROGRAM_EVENT.CalibrateHeightAck,
  [PROGRAM_EVENT.ResetPosition]: PROGRAM_EVENT.ResetPositionAck,
}

// ── Program ────────────────────────────────────────────────────────────────

type ProgramState = {
  status: 'idle' | 'running' | 'paused'
  exercises: ExercisePayload[]
  exerciseIndex: number
  set: number
  rep: number
  /** Armed lazily by the first tick after (re)start, so `handle` needs no clock. */
  nextRepAt: number | null
}

function idleProgram(): ProgramState {
  return {
    status: 'idle',
    exercises: [],
    exerciseIndex: 0,
    set: 0,
    rep: 0,
    nextRepAt: null,
  }
}

type Playback = {
  videoId: string
  /** Armed lazily by the first tick, like the rep timer. */
  startedAt: number | null
  lastProgressAt: number
}

type Download = {
  /** Armed lazily by the first tick, like the rep timer. */
  startedAt: number | null
  lastProgressAt: number
}

type GameState = {
  /** The Game ID the console loaded. */
  game: string
  /** Number of runs started so far; the next run is `runsStarted + 1`. */
  runsStarted: number
  /** Armed lazily by the first tick, like the rep timer. */
  nextStartAt: number | null
  runStartedAt: number | null
}

function isProgramStart(
  payload: unknown,
): payload is { exerciseData: ExercisePayload[] } {
  return (
    typeof payload === 'object' &&
    payload !== null &&
    Array.isArray((payload as { exerciseData?: unknown }).exerciseData)
  )
}

export function createSimulatedHeadset(
  options: SimulatedHeadsetOptions = {},
): SimulatedHeadset {
  const repIntervalMs = options.repIntervalMs ?? REP_INTERVAL_MS
  const downloadDurationMs = options.downloadDurationMs ?? DOWNLOAD_DURATION_MS
  const progressIntervalMs = options.progressIntervalMs ?? PROGRESS_INTERVAL_MS
  const ignoreVideoStop = options.ignoreVideoStop ?? false
  const videoDurationSec = options.videoDurationSec

  const gameRunStartDelayMs =
    options.gameRunStartDelayMs ?? GAME_RUN_START_DELAY_MS
  const gameRunDurationMs = options.gameRunDurationMs ?? GAME_RUN_DURATION_MS

  let playback: Playback | null = null
  let game: GameState | null = null

  let program = idleProgram()
  /** Ids the headset holds as `ready`. Starts empty; nothing is seeded. */
  const library = new Set<string>()
  const downloads = new Map<string, Download>()

  function handleProgram(event: string, payload: unknown) {
    switch (event) {
      case PROGRAM_EVENT.Start:
        if (isProgramStart(payload) && payload.exerciseData.length > 0) {
          program = {
            ...idleProgram(),
            status: 'running',
            exercises: payload.exerciseData,
          }
        }
        return
      case PROGRAM_EVENT.Pause:
        if (program.status === 'running') {
          program.status = 'paused'
          program.nextRepAt = null
        } else if (program.status === 'paused') {
          program.status = 'running'
        }
        return
      case PROGRAM_EVENT.End:
        program = idleProgram()
        return
      case PROGRAM_EVENT.SettingsChange: {
        const settings = payload as Partial<ExercisePayload> | null
        program.exercises = program.exercises.map((ex) =>
          ex.id === settings?.id ? { ...ex, ...settings } : ex,
        )
        return
      }
      case PROGRAM_EVENT.ChangeExercise: {
        const index = program.exercises.findIndex((ex) => ex.id === payload)
        if (index === -1) return
        program.exerciseIndex = index
        program.set = 0
        program.rep = 0
        program.nextRepAt = null
        return
      }
    }
  }

  /** One rep completes: the same sequence the headset build emits. */
  function completeRep(): Emit[] {
    const emits: Emit[] = []
    const exercise = program.exercises[program.exerciseIndex]

    emits.push(
      jsonEmit(PROGRAM_EVENT.RepEnd, {
        previousRep: program.rep,
        progress: Math.random(),
      }),
    )

    if (program.rep < exercise.reps - 1) {
      program.rep++
      return emits
    }

    program.rep = 0
    program.set++
    emits.push(jsonEmit(PROGRAM_EVENT.SetEnd, { previousSet: program.set }))

    if (program.set < exercise.sets) {
      return emits
    }

    if (program.exerciseIndex < program.exercises.length - 1) {
      // The headset reports the exercise it just completed, not the next one.
      emits.push({ event: PROGRAM_EVENT.ChangeExercise, payload: exercise.id })
      program.exerciseIndex++
      program.set = 0
      return emits
    }

    emits.push({ event: PROGRAM_EVENT.End })
    program = idleProgram()
    return emits
  }

  function tickProgram(now: number): Emit[] {
    if (program.status !== 'running') return []
    if (program.nextRepAt === null) {
      program.nextRepAt = now + repIntervalMs
      return []
    }
    if (now < program.nextRepAt) return []
    program.nextRepAt = now + repIntervalMs
    return completeRep()
  }

  // ── Video library ────────────────────────────────────────────────────────

  function libraryState(): Emit {
    return jsonEmit(VIDEO_EVENT.LibraryState, {
      videos: [...library].map((videoId) => ({
        videoId,
        status: VIDEO_DEVICE_STATUS.Ready,
      })),
      freeBytes: FREE_BYTES,
    } satisfies VideoLibraryStatePayload)
  }

  function startDownload(videoId: string): Emit[] {
    if (videoId.startsWith(FAILING_VIDEO_ID_PREFIX)) {
      return [
        jsonEmit(VIDEO_EVENT.DownloadFailed, {
          videoId,
          reason: VIDEO_DOWNLOAD_FAILURE_REASON.Unavailable,
        } satisfies VideoDownloadFailedPayload),
      ]
    }

    const ack: Emit = { event: VIDEO_EVENT.DownloadAck, payload: videoId }

    if (library.has(videoId)) {
      // An already-cached bundle ticks 0/0 once, then completes.
      return [
        ack,
        jsonEmit(VIDEO_EVENT.DownloadProgress, {
          videoId,
          bytesDownloaded: 0,
          sizeBytes: 0,
        } satisfies VideoDownloadProgressPayload),
        { event: VIDEO_EVENT.DownloadComplete, payload: videoId },
      ]
    }

    downloads.set(videoId, { startedAt: null, lastProgressAt: 0 })
    return [ack]
  }

  function handleVideo(event: string, payload: unknown): Emit[] {
    if (event === VIDEO_EVENT.LibraryStateRequest) return [libraryState()]
    if (typeof payload !== 'string') return []

    switch (event) {
      case VIDEO_EVENT.DownloadStart:
        return startDownload(payload)
      case VIDEO_EVENT.DownloadCancel:
        // The headset build acks a cancel but does not stop a running download.
        return [
          { event: VIDEO_EVENT.DownloadCancelAck, payload },
          { event: VIDEO_EVENT.DownloadCancelComplete, payload },
        ]
      case VIDEO_EVENT.Delete:
        library.delete(payload)
        downloads.delete(payload)
        return [
          { event: VIDEO_EVENT.DeleteAck, payload },
          { event: VIDEO_EVENT.DeleteComplete, payload },
        ]
      case VIDEO_EVENT.Play:
        playback = { videoId: payload, startedAt: null, lastProgressAt: 0 }
        return [{ event: VIDEO_EVENT.PlayAck, payload }]
      case VIDEO_EVENT.Stop:
        if (ignoreVideoStop) return []
        if (playback?.videoId === payload) playback = null
        return [{ event: VIDEO_EVENT.StopAck, payload }]
      default:
        return []
    }
  }

  function tickDownloads(now: number): Emit[] {
    const emits: Emit[] = []

    for (const [videoId, download] of downloads) {
      if (download.startedAt === null) {
        download.startedAt = now
        download.lastProgressAt = now
        continue
      }

      const elapsed = now - download.startedAt
      if (elapsed >= downloadDurationMs) {
        downloads.delete(videoId)
        library.add(videoId)
        emits.push({ event: VIDEO_EVENT.DownloadComplete, payload: videoId })
        continue
      }

      if (now - download.lastProgressAt >= progressIntervalMs) {
        download.lastProgressAt = now
        emits.push(
          jsonEmit(VIDEO_EVENT.DownloadProgress, {
            videoId,
            bytesDownloaded: Math.floor(
              (VIDEO_SIZE_BYTES * elapsed) / downloadDurationMs,
            ),
            sizeBytes: VIDEO_SIZE_BYTES,
          } satisfies VideoDownloadProgressPayload),
        )
      }
    }

    return emits
  }

  function tickPlayback(now: number): Emit[] {
    if (!playback || videoDurationSec == null) return []
    if (playback.startedAt === null) {
      playback.startedAt = now
      playback.lastProgressAt = now
      return []
    }

    const elapsedMs = now - playback.startedAt
    if (elapsedMs >= videoDurationSec * 1000) {
      playback = null
      return [{ event: VIDEO_EVENT.Ended }]
    }
    if (now - playback.lastProgressAt < PLAYBACK_PROGRESS_INTERVAL_MS) return []

    playback.lastProgressAt = now
    return [
      jsonEmit(VIDEO_EVENT.PlaybackProgress, {
        videoId: playback.videoId,
        positionSec: Math.floor(elapsedMs / 1000),
        durationSec: videoDurationSec,
      } satisfies VideoPlaybackProgressPayload),
    ]
  }

  // ── Game ─────────────────────────────────────────────────────────────────

  /** Figures that grow with the run number, so a history of runs looks real. */
  function runResults(runNumber: number, cutShort: boolean): GameRunEndPayload {
    return {
      runNumber,
      score: 100 * runNumber + 40,
      level: runNumber + 1,
      bestCombo: 3 + runNumber,
      cubesPlaced: 10 * runNumber,
      bombsDefused: runNumber,
      bombsExploded: runNumber % 2,
      runSec: cutShort ? 4.5 : gameRunDurationMs / 1000,
      plankSec: cutShort ? 3 : (gameRunDurationMs / 1000) * 0.8,
      cutShort,
    }
  }

  function handleGame(event: string, payload: unknown): Emit[] {
    switch (event) {
      case GAME_EVENT.Load: {
        const gameId = (payload as { game?: unknown } | null)?.game
        if (typeof gameId !== 'string' || !gameId) return []
        game = {
          game: gameId,
          runsStarted: 0,
          nextStartAt: null,
          runStartedAt: null,
        }
        return [{ event: GAME_EVENT.LoadAck }]
      }
      case GAME_EVENT.End: {
        const emits: Emit[] = []
        // A run still going is reported cut short before the ack (ADR 0012).
        if (game?.runStartedAt != null) {
          emits.push(
            jsonEmit(GAME_EVENT.RoundEnd, runResults(game.runsStarted, true)),
          )
        }
        game = null
        emits.push({ event: GAME_EVENT.EndAck })
        return emits
      }
      default:
        return []
    }
  }

  function tickGame(now: number): Emit[] {
    if (!game) return []
    if (game.nextStartAt === null && game.runStartedAt === null) {
      game.nextStartAt = now + gameRunStartDelayMs
      return []
    }
    if (game.runStartedAt === null) {
      if (game.nextStartAt === null || now < game.nextStartAt) return []
      game.runsStarted++
      game.runStartedAt = now
      game.nextStartAt = null
      return [
        jsonEmit(GAME_EVENT.RoundStart, {
          runNumber: game.runsStarted,
        } satisfies GameRunStartPayload),
      ]
    }
    if (now - game.runStartedAt < gameRunDurationMs) return []
    const runNumber = game.runsStarted
    game.runStartedAt = null
    game.nextStartAt = now + gameRunStartDelayMs
    return [jsonEmit(GAME_EVENT.RoundEnd, runResults(runNumber, false))]
  }

  // ── Public API ───────────────────────────────────────────────────────────

  function handle(event: string, rawPayload?: unknown): Emit[] {
    const payload = parsePayload(rawPayload)
    handleProgram(event, payload)
    const ack = PROGRAM_ACK[event]
    if (ack) return [{ event: ack }]
    const gameEmits = handleGame(event, payload)
    if (gameEmits.length > 0) return gameEmits
    return handleVideo(event, payload)
  }

  function tick(now: number): Emit[] {
    return [
      ...tickProgram(now),
      ...tickDownloads(now),
      ...tickPlayback(now),
      ...tickGame(now),
    ]
  }

  return { handle, tick }
}
