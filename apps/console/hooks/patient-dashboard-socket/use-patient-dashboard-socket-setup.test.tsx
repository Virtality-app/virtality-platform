import { useRef, useState } from 'react'
import { EventEmitter } from 'node:events'
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DashboardHandler, DashboardState } from './types'
import {
  REJOIN_PAUSE_ACK_WAIT_MS,
  SESSION_END_ACK_TIMEOUT_MS,
  SESSION_REATTACH_WAIT_MS,
} from './use-headset-reattach'
import usePatientDashboardSocketSetup from './use-patient-dashboard-socket-setup'

const api = vi.hoisted(() => ({
  start: vi.fn(),
  upsert: vi.fn(),
  interrupt: vi.fn(),
}))

vi.mock('@virtality/react-query', () => ({
  getQueryClient: () => ({ invalidateQueries: vi.fn() }),
  useORPC: () => ({}),
  useStartPatientSessionFromAck: () => ({ mutateAsync: api.start }),
  useUpsertPatientSessionData: () => ({ mutateAsync: api.upsert }),
  useInterruptPatientSession: () => ({ mutateAsync: api.interrupt }),
  useSyncSessionWorkingCopy: () => ({
    mutateAsync: vi.fn(() => new Promise(() => {})),
  }),
}))
vi.mock('@/lib/notify', () => ({
  notify: { error: vi.fn(), success: vi.fn(), attention: vi.fn() },
}))
vi.mock('@/lib/client-log', () => ({
  clientLog: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
  errorAttributes: () => ({}),
}))

const exercise = {
  id: 'row-1',
  exerciseId: 'ex-1',
  sets: 2,
  reps: 3,
  restTime: 0,
  holdTime: 0,
  speed: 1,
  romMode: 0,
}

const progress = {
  id: 'ex-1',
  currentSet: 1,
  totalSets: 2,
  currentRep: 2,
  totalReps: 3,
}

function setup() {
  const socket = Object.assign(new EventEmitter(), {
    connected: true,
    io: { opts: { query: { roomCode: 'room-1' } } },
  })
  const program = { End: vi.fn(), Pause: vi.fn(), ChangeExercise: vi.fn() }
  const initial = {
    exercises: [exercise],
    isDialogOpen: false,
    completionSessionId: null,
    programState: 'launching',
    selectedDevice: { socket, events: { program } },
    selectedProgram: null,
    selectedMode: 'main',
    inQuickStart: true,
    activeExerciseData: progress,
    pendingExerciseChange: null,
  } as unknown as DashboardState

  const { result, unmount } = renderHook(() => {
    const [state, setState] = useState(initial)
    const currExercise = useRef(0)
    const merge = (patch: Partial<DashboardState>) =>
      setState((previous) => ({ ...previous, ...patch }))
    const live = usePatientDashboardSocketSetup({
      state,
      handler: {
        setProgramState: (programState: DashboardState['programState']) =>
          merge({ programState }),
        setActiveExerciseData: (
          activeExerciseData: DashboardState['activeExerciseData'],
        ) => merge({ activeExerciseData }),
        updatePatientDashboardState: merge,
      } as unknown as DashboardHandler,
      patientId: 'patient-1',
      currExercise,
      patientLocalData: {} as never,
      plot: {
        state: { plotData: [] },
        handler: { setPlotData: vi.fn() },
        setPlotData: vi.fn(),
      } as never,
    })
    return { state, live }
  })

  const emit = (event: string, payload?: unknown) =>
    act(async () => void socket.emit(event, payload))
  const wait = (ms: number) =>
    act(async () => void (await vi.advanceTimersByTimeAsync(ms)))

  return { result, unmount, emit, wait, program }
}

/** A session the headset confirmed and the server saved. */
async function startedSession() {
  const session = setup()
  await session.emit('programStartAck')
  const sessionId = session.result.current.live.patientSessionId.current
  expect(session.result.current.state.programState).toBe('started')
  expect(sessionId).not.toBe('')
  return { ...session, sessionId }
}

beforeEach(() => {
  vi.clearAllMocks()
  api.start.mockResolvedValue(undefined)
  api.upsert.mockResolvedValue(undefined)
  api.interrupt.mockResolvedValue(undefined)
  vi.useFakeTimers()
})
afterEach(() => vi.useRealTimers())

describe('a headset that drops mid-session', () => {
  it('keeps a running session, and shows it paused when the headset rejoins', async () => {
    const { result, emit, wait, sessionId } = await startedSession()

    await emit('memberLeft')
    expect(result.current.live.headsetAway).toBe(true)
    await wait(SESSION_REATTACH_WAIT_MS - 1000)
    await emit('roomComplete')
    await emit('programPauseAck')

    expect(result.current.live.headsetAway).toBe(false)
    expect(result.current.state.programState).toBe('paused')
    expect(result.current.state.activeExerciseData).toEqual(progress)

    // The physio resumes the same session.
    await emit('programPauseAck')
    expect(result.current.state.programState).toBe('started')
    await wait(SESSION_REATTACH_WAIT_MS)
    expect(result.current.live.patientSessionId.current).toBe(sessionId)
    expect(api.interrupt).not.toHaveBeenCalled()
  })

  it('keeps a session that was already paused, with no ack from the headset', async () => {
    const { result, emit, wait, sessionId } = await startedSession()
    await emit('programPauseAck')

    await emit('memberLeft')
    await emit('roomComplete')
    await wait(SESSION_REATTACH_WAIT_MS)

    expect(result.current.live.headsetAway).toBe(false)
    expect(result.current.state.programState).toBe('paused')
    expect(result.current.live.patientSessionId.current).toBe(sessionId)
    expect(api.interrupt).not.toHaveBeenCalled()
  })

  it('shows the program paused when the rejoined headset does not report it', async () => {
    const { result, emit, wait } = await startedSession()

    await emit('memberLeft')
    await emit('roomComplete')
    await wait(REJOIN_PAUSE_ACK_WAIT_MS)

    expect(result.current.live.headsetAway).toBe(false)
    expect(result.current.state.programState).toBe('paused')
  })

  it('interrupts once when the headset stays away, and ends its program if it returns late', async () => {
    const { result, emit, wait, program, sessionId } = await startedSession()

    await emit('memberLeft')
    await wait(SESSION_REATTACH_WAIT_MS)
    expect(api.interrupt).toHaveBeenCalledExactlyOnceWith({ id: sessionId })
    expect(result.current.state.programState).toBe('ready')

    await emit('roomComplete')
    expect(program.End).toHaveBeenCalledOnce()
    await emit('programPauseAck')
    expect(result.current.state.programState).toBe('ready')
    await wait(SESSION_REATTACH_WAIT_MS)
    expect(api.interrupt).toHaveBeenCalledOnce()
  })

  it('starts the wait over when the headset drops again', async () => {
    const { emit, wait } = await startedSession()

    await emit('memberLeft')
    await wait(SESSION_REATTACH_WAIT_MS - 1000)
    await emit('roomComplete')
    await emit('memberLeft')
    await wait(SESSION_REATTACH_WAIT_MS - 1000)
    expect(api.interrupt).not.toHaveBeenCalled()
  })

  it('lets the clinician finish the session while the headset is away', async () => {
    const { result, emit, wait, program, sessionId } = await startedSession()

    await emit('memberLeft')
    await act(async () => result.current.live.requestSessionEnd())

    expect(result.current.state).toMatchObject({
      isDialogOpen: true,
      completionSessionId: sessionId,
      programState: 'ready',
    })
    await wait(SESSION_REATTACH_WAIT_MS)
    expect(api.interrupt).not.toHaveBeenCalled()

    await emit('roomComplete')
    await emit('programEndAck')
    expect(program.End).toHaveBeenCalledOnce()
    expect(result.current.state.completionSessionId).toBe(sessionId)
  })

  it('interrupts the session when the clinician leaves the dashboard during the wait', async () => {
    const { unmount, emit, sessionId } = await startedSession()

    await emit('memberLeft')
    await act(async () => unmount())

    expect(api.interrupt).toHaveBeenCalledExactlyOnceWith({ id: sessionId })
  })

  it('drops a launch the headset never confirmed at once', async () => {
    const { result, emit } = setup()

    await emit('memberLeft')

    expect(result.current.state.programState).toBe('ready')
    expect(result.current.live.headsetAway).toBe(false)
    expect(api.interrupt).not.toHaveBeenCalled()
  })
})

describe('ending a session', () => {
  it('waits for the headset to confirm', async () => {
    const { result, emit, wait, program, sessionId } = await startedSession()

    act(() => result.current.live.requestSessionEnd())
    expect(program.End).toHaveBeenCalledOnce()
    expect(result.current.state.isDialogOpen).toBe(false)

    await emit('programEndAck')
    expect(result.current.state.completionSessionId).toBe(sessionId)
    await wait(SESSION_END_ACK_TIMEOUT_MS)
    expect(result.current.state.completionSessionId).toBe(sessionId)
  })

  it('ends without the headset when it never answers', async () => {
    const { result, emit, wait, program, sessionId } = await startedSession()

    act(() => result.current.live.requestSessionEnd())
    await wait(SESSION_END_ACK_TIMEOUT_MS)
    expect(result.current.state.completionSessionId).toBe(sessionId)

    // It was in the room all along, so a later rejoin ends nothing.
    await emit('roomComplete')
    expect(program.End).toHaveBeenCalledOnce()
  })

  it('sends End again when the headset dropped before confirming it', async () => {
    const { result, emit, program } = await startedSession()

    act(() => result.current.live.requestSessionEnd())
    await emit('memberLeft')
    await emit('roomComplete')

    expect(program.End).toHaveBeenCalledTimes(2)
  })
})
