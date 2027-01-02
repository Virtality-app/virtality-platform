import { describe, expect, it } from 'vitest'
import {
  GAME_EVENT,
  PROGRAM_EVENT,
  ROOM_EVENT,
  SPACE_EVENT,
  VIDEO_EVENT,
} from '@virtality/shared/types'
import { createSimulatedHeadset, type Emit } from './simulated-headset'

const exercises = [
  { id: 'ex-1', sets: 2, reps: 2, restTime: 0, holdTime: 0, speed: 1 },
  { id: 'ex-2', sets: 1, reps: 1, restTime: 0, holdTime: 0, speed: 1 },
]

const programStart = {
  exerciseData: exercises,
  settings: { avatarId: 'a', sessionNumber: 1, mapId: 'm' },
}

const json = (value: unknown) => JSON.stringify(value)
const jsonEmitted = (event: string, value: unknown): Emit => ({
  event,
  payload: json(value),
})

describe('program acks', () => {
  it.each<[string, unknown, string]>([
    [PROGRAM_EVENT.Start, programStart, PROGRAM_EVENT.StartAck],
    [PROGRAM_EVENT.Pause, undefined, PROGRAM_EVENT.PauseAck],
    [PROGRAM_EVENT.End, undefined, PROGRAM_EVENT.EndAck],
    [PROGRAM_EVENT.ChangeExercise, 'ex-1', PROGRAM_EVENT.ChangeExerciseAck],
    [
      PROGRAM_EVENT.SettingsChange,
      exercises[0],
      PROGRAM_EVENT.SettingsChangeAck,
    ],
    [PROGRAM_EVENT.WarmupStart, { settings: {} }, PROGRAM_EVENT.WarmupStartAck],
    [PROGRAM_EVENT.WarmupEnd, undefined, PROGRAM_EVENT.WarmupEndAck],
    [PROGRAM_EVENT.SittingChange, true, PROGRAM_EVENT.SittingChangeAck],
    [
      PROGRAM_EVENT.CalibrateHeight,
      undefined,
      PROGRAM_EVENT.CalibrateHeightAck,
    ],
    [PROGRAM_EVENT.ResetPosition, undefined, PROGRAM_EVENT.ResetPositionAck],
  ])('%s', (event, payload, ack) => {
    const headset = createSimulatedHeadset()
    expect(headset.handle(event, payload)).toEqual<Emit[]>([{ event: ack }])
  })
})

function collect(
  headset: ReturnType<typeof createSimulatedHeadset>,
  from: number,
  to: number,
  step: number,
) {
  const out: Emit[] = []
  for (let now = from; now <= to; now += step) out.push(...headset.tick(now))
  return out
}

describe('program progress', () => {
  const repIntervalMs = 100

  it('does nothing before a program starts', () => {
    const headset = createSimulatedHeadset({ repIntervalMs })
    expect(collect(headset, 0, 1000, 100)).toEqual([])
  })

  it('walks reps, sets and exercises, then ends the program', () => {
    const headset = createSimulatedHeadset({ repIntervalMs })
    headset.handle(PROGRAM_EVENT.Start, programStart)

    const emits = collect(headset, 0, 1000, 50).map((e) => [e.event, e.payload])

    expect(emits).toEqual([
      // ex-1, set 1
      [PROGRAM_EVENT.RepEnd, expect.stringContaining('"previousRep":0')],
      [PROGRAM_EVENT.RepEnd, expect.stringContaining('"previousRep":1')],
      [PROGRAM_EVENT.SetEnd, json({ previousSet: 1 })],
      // ex-1, set 2
      [PROGRAM_EVENT.RepEnd, expect.stringContaining('"previousRep":0')],
      [PROGRAM_EVENT.RepEnd, expect.stringContaining('"previousRep":1')],
      [PROGRAM_EVENT.SetEnd, json({ previousSet: 2 })],
      [PROGRAM_EVENT.ChangeExercise, 'ex-1'],
      // ex-2
      [PROGRAM_EVENT.RepEnd, expect.stringContaining('"previousRep":0')],
      [PROGRAM_EVENT.SetEnd, json({ previousSet: 1 })],
      [PROGRAM_EVENT.End, undefined],
    ])
  })

  it('reports a progress fraction on every rep', () => {
    const headset = createSimulatedHeadset({ repIntervalMs })
    headset.handle(PROGRAM_EVENT.Start, programStart)
    headset.tick(0)
    const [rep] = headset.tick(repIntervalMs)
    const parsed = JSON.parse(rep.payload as string)
    expect(parsed.progress).toBeGreaterThanOrEqual(0)
    expect(parsed.progress).toBeLessThanOrEqual(1)
  })

  it('accepts the JSON-text form of the start payload', () => {
    const headset = createSimulatedHeadset({ repIntervalMs })
    headset.handle(PROGRAM_EVENT.Start, json(programStart))
    headset.tick(0)
    expect(headset.tick(repIntervalMs)).toHaveLength(1)
  })

  it('pauses and resumes on the same event', () => {
    const headset = createSimulatedHeadset({ repIntervalMs })
    headset.handle(PROGRAM_EVENT.Start, programStart)
    headset.handle(PROGRAM_EVENT.Pause)
    expect(collect(headset, 0, 1000, 100)).toEqual([])
    headset.handle(PROGRAM_EVENT.Pause)
    expect(collect(headset, 1000, 1100, 100)).toHaveLength(1)
  })

  it('ignores a start with no exercises', () => {
    const headset = createSimulatedHeadset({ repIntervalMs })
    headset.handle(PROGRAM_EVENT.Start, { ...programStart, exerciseData: [] })
    expect(collect(headset, 0, 1000, 100)).toEqual([])
  })

  it('stops on programEnd', () => {
    const headset = createSimulatedHeadset({ repIntervalMs })
    headset.handle(PROGRAM_EVENT.Start, programStart)
    headset.handle(PROGRAM_EVENT.End)
    expect(collect(headset, 0, 1000, 100)).toEqual([])
  })

  it('applies new reps and sets to the exercise a settings change names', () => {
    const headset = createSimulatedHeadset({ repIntervalMs })
    headset.handle(PROGRAM_EVENT.Start, programStart)
    headset.handle(PROGRAM_EVENT.SettingsChange, {
      ...exercises[0],
      reps: 1,
      sets: 1,
    })
    expect(
      collect(headset, 0, 200, 100)
        .slice(0, 3)
        .map((e) => [e.event, e.payload]),
    ).toEqual([
      [PROGRAM_EVENT.RepEnd, expect.stringContaining('"previousRep":0')],
      [PROGRAM_EVENT.SetEnd, json({ previousSet: 1 })],
      [PROGRAM_EVENT.ChangeExercise, 'ex-1'],
    ])
  })

  it('jumps to the requested exercise and restarts its count', () => {
    const headset = createSimulatedHeadset({ repIntervalMs })
    headset.handle(PROGRAM_EVENT.Start, programStart)
    headset.tick(100)
    headset.handle(PROGRAM_EVENT.ChangeExercise, 'ex-2')
    expect(collect(headset, 200, 300, 100).map((e) => e.event)).toEqual([
      PROGRAM_EVENT.RepEnd,
      PROGRAM_EVENT.SetEnd,
      PROGRAM_EVENT.End,
    ])
  })
})

describe('video library', () => {
  const downloadDurationMs = 1000
  const progressIntervalMs = 250

  const create = () =>
    createSimulatedHeadset({ downloadDurationMs, progressIntervalMs })

  it('starts with an empty library', () => {
    const [state] = create().handle(VIDEO_EVENT.LibraryStateRequest)
    expect(state.event).toBe(VIDEO_EVENT.LibraryState)
    const parsed = JSON.parse(state.payload as string)
    expect(parsed.videos).toEqual([])
    expect(parsed.freeBytes).toBeGreaterThan(0)
  })

  it('acks a download start with the bare videoId', () => {
    expect(create().handle(VIDEO_EVENT.DownloadStart, 'vid-1')).toEqual([
      { event: VIDEO_EVENT.DownloadAck, payload: 'vid-1' },
    ])
  })

  it('fails a fail- prefixed id as unavailable instead of acking', () => {
    expect(create().handle(VIDEO_EVENT.DownloadStart, 'fail-x')).toEqual([
      jsonEmitted(VIDEO_EVENT.DownloadFailed, {
        videoId: 'fail-x',
        reason: 'unavailable',
      }),
    ])
  })

  it('ticks progress, completes, and then lists the video as ready', () => {
    const headset = create()
    headset.handle(VIDEO_EVENT.DownloadStart, 'vid-1')

    const emits = collect(headset, 0, 1000, 50)
    const events = emits.map((e) => e.event)

    expect(
      events.filter((e) => e === VIDEO_EVENT.DownloadProgress),
    ).toHaveLength(3)
    expect(events.at(-1)).toBe(VIDEO_EVENT.DownloadComplete)
    expect(emits.at(-1)?.payload).toBe('vid-1')

    const progress = emits
      .filter((e) => e.event === VIDEO_EVENT.DownloadProgress)
      .map((e) => JSON.parse(e.payload as string))
    expect(progress[0].videoId).toBe('vid-1')
    expect(progress[0].bytesDownloaded).toBeLessThan(
      progress[2].bytesDownloaded,
    )
    expect(progress[2].bytesDownloaded).toBeLessThanOrEqual(
      progress[2].sizeBytes,
    )

    expect(headset.tick(2000)).toEqual([])

    const [state] = headset.handle(VIDEO_EVENT.LibraryStateRequest)
    expect(JSON.parse(state.payload as string).videos).toEqual([
      { videoId: 'vid-1', status: 'ready' },
    ])
  })

  it('can hold back the library report until a running download ends', () => {
    const headset = createSimulatedHeadset({
      downloadDurationMs,
      progressIntervalMs,
      libraryReportAfterDownload: true,
    })
    headset.handle(VIDEO_EVENT.DownloadStart, 'vid-1')
    headset.tick(0)

    expect(headset.handle(VIDEO_EVENT.LibraryStateRequest)).toEqual([])

    const emits = collect(headset, 50, 1000, 50)
    expect(emits.map((e) => e.event).slice(-2)).toEqual([
      VIDEO_EVENT.DownloadComplete,
      VIDEO_EVENT.LibraryState,
    ])
    expect(JSON.parse(emits.at(-1)?.payload as string).videos).toEqual([
      { videoId: 'vid-1', status: 'ready' },
    ])
    expect(headset.handle(VIDEO_EVENT.LibraryStateRequest)).toHaveLength(1)
  })

  it('ticks 0/0 and completes an already-ready video immediately', () => {
    const headset = create()
    headset.handle(VIDEO_EVENT.DownloadStart, 'vid-1')
    collect(headset, 0, 1000, 50)
    expect(headset.handle(VIDEO_EVENT.DownloadStart, 'vid-1')).toEqual([
      { event: VIDEO_EVENT.DownloadAck, payload: 'vid-1' },
      jsonEmitted(VIDEO_EVENT.DownloadProgress, {
        videoId: 'vid-1',
        bytesDownloaded: 0,
        sizeBytes: 0,
      }),
      { event: VIDEO_EVENT.DownloadComplete, payload: 'vid-1' },
    ])
  })

  it('acks a cancel without stopping the download, like the headset build', () => {
    const headset = create()
    headset.handle(VIDEO_EVENT.DownloadStart, 'vid-1')
    expect(headset.handle(VIDEO_EVENT.DownloadCancel, 'vid-1')).toEqual([
      { event: VIDEO_EVENT.DownloadCancelAck, payload: 'vid-1' },
      { event: VIDEO_EVENT.DownloadCancelComplete, payload: 'vid-1' },
    ])
    expect(collect(headset, 0, 1000, 50).at(-1)?.event).toBe(
      VIDEO_EVENT.DownloadComplete,
    )
  })

  it('deletes a ready video', () => {
    const headset = create()
    headset.handle(VIDEO_EVENT.DownloadStart, 'vid-1')
    collect(headset, 0, 1000, 50)
    expect(headset.handle(VIDEO_EVENT.Delete, 'vid-1')).toEqual([
      { event: VIDEO_EVENT.DeleteAck, payload: 'vid-1' },
      { event: VIDEO_EVENT.DeleteComplete, payload: 'vid-1' },
    ])
    const [state] = headset.handle(VIDEO_EVENT.LibraryStateRequest)
    expect(JSON.parse(state.payload as string).videos).toEqual([])
  })

  it('deleting an in-flight download stops it', () => {
    const headset = create()
    headset.handle(VIDEO_EVENT.DownloadStart, 'vid-1')
    headset.tick(0)
    headset.handle(VIDEO_EVENT.Delete, 'vid-1')
    expect(collect(headset, 100, 2000, 50)).toEqual([])
  })

  it.each([
    [VIDEO_EVENT.Play, VIDEO_EVENT.PlayAck],
    [VIDEO_EVENT.Stop, VIDEO_EVENT.StopAck],
  ])('%s acks with the videoId', (event, ack) => {
    expect(create().handle(event, 'vid-1')).toEqual([
      { event: ack, payload: 'vid-1' },
    ])
  })

  it('leaves videoStop unanswered when told to ignore it', () => {
    expect(
      createSimulatedHeadset({ ignoreVideoStop: true }).handle(
        VIDEO_EVENT.Stop,
        'vid-1',
      ),
    ).toEqual([])
  })

  it.each([
    VIDEO_EVENT.DownloadPause,
    VIDEO_EVENT.Pause,
    'onRequestOffer',
    'roomComplete',
    'something-unknown',
  ])('ignores %s', (event) => {
    expect(create().handle(event, 'x')).toEqual([])
  })
})

describe('video playback', () => {
  const progressOf = (emit: Emit) => JSON.parse(emit.payload as string)

  it('reports no playback by default, like the headset build', () => {
    const headset = createSimulatedHeadset()
    headset.handle(VIDEO_EVENT.Play, 'vid-1')
    expect(collect(headset, 0, 5000, 100)).toEqual([])
  })

  it('reports progress each second, then ends the video', () => {
    const headset = createSimulatedHeadset({ videoDurationSec: 3 })
    headset.handle(VIDEO_EVENT.Play, 'vid-1')
    const emits = collect(headset, 0, 4000, 100)

    expect(emits.map((e) => e.event)).toEqual([
      VIDEO_EVENT.PlaybackProgress,
      VIDEO_EVENT.PlaybackProgress,
      VIDEO_EVENT.Ended,
    ])
    expect(progressOf(emits[0])).toEqual({
      videoId: 'vid-1',
      positionSec: 1,
      durationSec: 3,
    })
    expect(progressOf(emits[1]).positionSec).toBe(2)
  })

  it('stops reporting once the video is stopped', () => {
    const headset = createSimulatedHeadset({ videoDurationSec: 60 })
    headset.handle(VIDEO_EVENT.Play, 'vid-1')
    collect(headset, 0, 1500, 100)
    headset.handle(VIDEO_EVENT.Stop, 'vid-1')
    expect(collect(headset, 1600, 5000, 100)).toEqual([])
  })

  it('keeps playing when a stop names another video', () => {
    const headset = createSimulatedHeadset({ videoDurationSec: 60 })
    headset.handle(VIDEO_EVENT.Play, 'vid-1')
    headset.handle(VIDEO_EVENT.Stop, 'vid-2')
    expect(collect(headset, 0, 1500, 100)).toHaveLength(1)
  })
})

describe('game', () => {
  const options = { gameRunStartDelayMs: 100, gameRunDurationMs: 1000 }
  const load = { game: 'PlankObjectCatcher', language: 'English' }

  it('acks a load, then starts and ends runs on its own clock', () => {
    const headset = createSimulatedHeadset(options)
    expect(headset.handle(GAME_EVENT.Load, load)).toEqual<Emit[]>([
      { event: GAME_EVENT.LoadAck },
      jsonEmitted(GAME_EVENT.SetupStep, { step: 'tutorial' }),
    ])

    const emits = collect(headset, 0, 1150, 50)
    expect(emits.map((emit) => emit.event)).toEqual([
      GAME_EVENT.SetupStep,
      GAME_EVENT.RoundStart,
      GAME_EVENT.RoundEnd,
      GAME_EVENT.SetupStep,
    ])
    expect(JSON.parse(emits[0]!.payload as string)).toEqual({
      step: 'takePosition',
    })
    expect(JSON.parse(emits[1]!.payload as string)).toEqual({ runNumber: 1 })
    expect(JSON.parse(emits[2]!.payload as string)).toMatchObject({
      runNumber: 1,
      cutShort: false,
    })
  })

  it('reports a run still going as cut short before the unload ack', () => {
    const headset = createSimulatedHeadset(options)
    headset.handle(GAME_EVENT.Load, load)
    collect(headset, 0, 300, 50)

    const emits = headset.handle(GAME_EVENT.End)
    expect(emits.map((emit) => emit.event)).toEqual([
      GAME_EVENT.RoundEnd,
      GAME_EVENT.EndAck,
    ])
    expect(JSON.parse(emits[0]!.payload as string)).toMatchObject({
      runNumber: 1,
      cutShort: true,
    })
    expect(collect(headset, 400, 3000, 50)).toEqual([])
  })

  it('acks an unload with no run going without a round', () => {
    const headset = createSimulatedHeadset(options)
    headset.handle(GAME_EVENT.Load, load)
    expect(headset.handle(GAME_EVENT.End)).toEqual<Emit[]>([
      { event: GAME_EVENT.EndAck },
    ])
  })

  it('acks an unload with nothing loaded', () => {
    expect(createSimulatedHeadset(options).handle(GAME_EVENT.End)).toEqual<
      Emit[]
    >([{ event: GAME_EVENT.EndAck }])
  })

  it.each<[string, Parameters<typeof createSimulatedHeadset>[0], unknown]>([
    ['busy with a loaded game', options, { reason: 'busy' }],
    [
      'no room scan',
      { ...options, roomScan: 'missing' },
      { reason: 'roomNotUsable', problem: 'noScan' },
    ],
    [
      'no room access',
      { ...options, roomScan: 'noAccess' },
      { reason: 'roomNotUsable', problem: 'noRoomAccess' },
    ],
    [
      'no room access, with a scan',
      { ...options, roomScan: 'noAccessScanned' },
      { reason: 'roomNotUsable', problem: 'noRoomAccess' },
    ],
    [
      'no clear floor',
      { ...options, roomNotUsable: true },
      { reason: 'roomNotUsable', problem: 'noClearFloor' },
    ],
  ])('refuses a load: %s', (name, headsetOptions, payload) => {
    const headset = createSimulatedHeadset(headsetOptions)
    if (name.startsWith('busy')) headset.handle(GAME_EVENT.Load, load)
    expect(headset.handle(GAME_EVENT.Load, load)).toEqual([
      jsonEmitted(GAME_EVENT.LoadFailed, payload),
    ])
  })

  it('refuses a game that is not in the build', () => {
    expect(
      createSimulatedHeadset(options).handle(GAME_EVENT.Load, {
        ...load,
        game: 'fail-Nope',
      }),
    ).toEqual([jsonEmitted(GAME_EVENT.LoadFailed, { reason: 'unknownGame' })])
  })

  it('reports what is loaded, the run in progress and finished runs', () => {
    const headset = createSimulatedHeadset(options)
    expect(headset.handle(GAME_EVENT.StateRequest)).toEqual([
      jsonEmitted(GAME_EVENT.State, {
        game: null,
        currentRunNumber: null,
        runs: [],
        paused: false,
        setupStep: null,
      }),
    ])

    headset.handle(GAME_EVENT.Load, load)
    const state = () =>
      JSON.parse(headset.handle(GAME_EVENT.StateRequest)[0]!.payload as string)
    expect(state()).toMatchObject({ setupStep: 'tutorial' })
    // Run 1 ends at ~1100 ms; run 2 starts at ~1200 ms.
    collect(headset, 0, 1150, 50)
    expect(state()).toMatchObject({ setupStep: 'takePosition' })
    collect(headset, 1200, 1300, 50)
    expect(state()).toMatchObject({
      game: 'PlankObjectCatcher',
      currentRunNumber: 2,
      runs: [{ runNumber: 1, cutShort: false }],
      setupStep: null,
    })
  })

  it('unloads by itself and tells the console when no run starts for too long', () => {
    const headset = createSimulatedHeadset({
      ...options,
      gameRunLimit: 1,
      gameIdleUnloadMs: 2000,
    })
    headset.handle(GAME_EVENT.Load, load)

    const emits = collect(headset, 0, 3500, 50)
    // The last run allowed ends with no call to take position again.
    expect(emits.map((emit) => emit.event)).toEqual([
      GAME_EVENT.SetupStep,
      GAME_EVENT.RoundStart,
      GAME_EVENT.RoundEnd,
      GAME_EVENT.End,
    ])
    expect(
      JSON.parse(headset.handle(GAME_EVENT.StateRequest)[0]!.payload as string),
    ).toMatchObject({ game: null })
  })

  it('acks each pause toggle, and does not answer with nothing loaded', () => {
    const headset = createSimulatedHeadset(options)
    expect(headset.handle(GAME_EVENT.Pause)).toEqual([])

    headset.handle(GAME_EVENT.Load, load)
    expect(headset.handle(GAME_EVENT.Pause)).toEqual<Emit[]>([
      { event: GAME_EVENT.PauseAck },
    ])
    const paused = () =>
      JSON.parse(headset.handle(GAME_EVENT.StateRequest)[0]!.payload as string)
        .paused
    expect(paused()).toBe(true)
    expect(headset.handle(GAME_EVENT.Pause)).toEqual<Emit[]>([
      { event: GAME_EVENT.PauseAck },
    ])
    expect(paused()).toBe(false)
  })

  it('stops the run clock while paused and carries on after a resume', () => {
    const headset = createSimulatedHeadset(options)
    headset.handle(GAME_EVENT.Load, load)
    // Run 1 starts at 100 ms; 250 ms of it have gone by at the pause.
    expect(collect(headset, 0, 300, 50).map((emit) => emit.event)).toEqual([
      GAME_EVENT.SetupStep,
      GAME_EVENT.RoundStart,
    ])

    headset.handle(GAME_EVENT.Pause)
    expect(collect(headset, 350, 5000, 50)).toEqual([])

    headset.handle(GAME_EVENT.Pause)
    // 750 ms left on the run's clock from the resume at 5050 ms.
    expect(collect(headset, 5050, 5750, 50)).toEqual([])
    expect(collect(headset, 5800, 5800, 50).map((emit) => emit.event)).toEqual([
      GAME_EVENT.RoundEnd,
      GAME_EVENT.SetupStep,
    ])
  })

  it('does not unload a paused game for inactivity', () => {
    const headset = createSimulatedHeadset({
      ...options,
      gameRunLimit: 0,
      gameIdleUnloadMs: 2000,
    })
    headset.handle(GAME_EVENT.Load, load)
    collect(headset, 0, 1000, 50)
    headset.handle(GAME_EVENT.Pause)
    expect(collect(headset, 1050, 10_000, 50)).toEqual([])

    headset.handle(GAME_EVENT.Pause)
    // 1000 ms of the 2000 ms wait were left at the pause.
    expect(collect(headset, 10_050, 10_950, 50)).toEqual([])
    expect(
      collect(headset, 11_000, 11_100, 50).map((emit) => emit.event),
    ).toEqual([GAME_EVENT.End])
  })
})

describe('room scan', () => {
  const status = (
    access: boolean,
    scanned: boolean | null,
    usable: boolean | null,
  ) => jsonEmitted(SPACE_EVENT.Status, { access, scanned, usable })

  it.each<[Parameters<typeof createSimulatedHeadset>[0], Emit]>([
    [{}, status(true, true, null)],
    [{ roomScan: 'missing' }, status(true, false, null)],
    [{ roomScan: 'noAccess' }, status(false, null, null)],
    [{ roomScan: 'noAccessScanned' }, status(false, null, null)],
  ])('answers a status request (%o)', (headsetOptions, expected) => {
    expect(
      createSimulatedHeadset(headsetOptions).handle(SPACE_EVENT.StatusRequest),
    ).toEqual([expected])
  })

  it('says whether the room is usable only while a game is loaded', () => {
    const headset = createSimulatedHeadset({ gameRunStartDelayMs: 100_000 })
    headset.handle(GAME_EVENT.Load, {
      game: 'PlankObjectCatcher',
      language: 'English',
    })
    expect(headset.handle(SPACE_EVENT.StatusRequest)).toEqual([
      status(true, true, true),
    ])
  })

  it('opens Space Setup and sends the new status when it closes', () => {
    const headset = createSimulatedHeadset({
      roomScan: 'missing',
      spaceSetupDurationMs: 1000,
    })
    expect(headset.handle(SPACE_EVENT.SetupStart)).toEqual([
      jsonEmitted(SPACE_EVENT.SetupStartAck, { started: true }),
    ])
    expect(collect(headset, 0, 1200, 100)).toEqual([status(true, true, null)])
  })

  it('only asks for room access when the scan is still there', () => {
    const headset = createSimulatedHeadset({
      roomScan: 'noAccessScanned',
      spaceSetupDurationMs: 1000,
    })
    expect(headset.handle(SPACE_EVENT.SetupStart)).toEqual([
      jsonEmitted(SPACE_EVENT.SetupStartAck, { started: true }),
      status(true, true, null),
    ])
    // No Space Setup: nothing closes later, and a game loads at once.
    expect(collect(headset, 0, 1200, 100)).toEqual([])
    expect(
      headset.handle(GAME_EVENT.Load, {
        game: 'PlankObjectCatcher',
        language: 'English',
      }),
    ).toEqual([
      { event: GAME_EVENT.LoadAck },
      jsonEmitted(GAME_EVENT.SetupStep, { step: 'tutorial' }),
    ])
  })

  it('refuses to scan outside the waiting room: a program or a loaded game', () => {
    const refused = [
      jsonEmitted(SPACE_EVENT.SetupStartAck, {
        started: false,
        reason: 'busy',
      }),
    ]
    const inProgram = createSimulatedHeadset()
    inProgram.handle(PROGRAM_EVENT.Start, programStart)
    expect(inProgram.handle(SPACE_EVENT.SetupStart)).toEqual(refused)

    const inGame = createSimulatedHeadset({ gameRunStartDelayMs: 100_000 })
    inGame.handle(GAME_EVENT.Load, {
      game: 'PlankObjectCatcher',
      language: 'English',
    })
    expect(inGame.handle(SPACE_EVENT.SetupStart)).toEqual(refused)
  })

  it('refuses a load while Space Setup is open', () => {
    const headset = createSimulatedHeadset()
    headset.handle(SPACE_EVENT.SetupStart)
    expect(
      headset.handle(GAME_EVENT.Load, {
        game: 'PlankObjectCatcher',
        language: 'English',
      }),
    ).toEqual([jsonEmitted(GAME_EVENT.LoadFailed, { reason: 'busy' })])
  })
})

describe('losing the connection mid-program', () => {
  const repIntervalMs = 100

  it('pauses a running program and reports the pause once back in the room', () => {
    const headset = createSimulatedHeadset({ repIntervalMs })
    headset.handle(PROGRAM_EVENT.Start, programStart)
    headset.disconnected()

    expect(collect(headset, 0, 1000, 100)).toEqual([])
    expect(headset.handle(ROOM_EVENT.RoomComplete)).toEqual([
      { event: PROGRAM_EVENT.PauseAck },
    ])
    expect(headset.handle(ROOM_EVENT.RoomComplete)).toEqual([])
  })

  it('reports nothing for a program the clinician had already paused', () => {
    const headset = createSimulatedHeadset({ repIntervalMs })
    headset.handle(PROGRAM_EVENT.Start, programStart)
    headset.handle(PROGRAM_EVENT.Pause)
    headset.disconnected()

    expect(headset.handle(ROOM_EVENT.RoomComplete)).toEqual([])
  })
})
