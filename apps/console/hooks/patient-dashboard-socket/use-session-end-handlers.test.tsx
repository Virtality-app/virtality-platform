import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ProgramStatus } from '@/types/models'
import useSessionEndHandlers from './use-session-end-handlers'

const clientLog = vi.hoisted(() => ({
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
}))
const notify = vi.hoisted(() => ({ error: vi.fn() }))

vi.mock('@/lib/client-log', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/client-log')>()),
  clientLog,
}))
vi.mock('@/lib/notify', () => ({ notify }))
vi.mock('@/lib/skip-safe-progress-flow', () => ({
  completeSessionInFlow: (state: unknown) => ({
    state,
    remoteUpserts: [{ id: 'row-1' }],
  }),
  interruptSessionInFlow: (state: unknown) => ({ state, remoteUpserts: [] }),
}))

function setup({
  sessionId = 'session-1',
  rows = [{ id: 'row-1' }],
  persist = vi.fn().mockResolvedValue(undefined),
} = {}) {
  const flow = {
    patientSessionIdRef: { current: sessionId },
    sessionExerciseRowsRef: { current: rows },
    readFlowState: vi.fn(() => ({})),
    writeFlowState: vi.fn(),
    setConfirmedExerciseIndex: vi.fn(),
  }
  const updatePatientDashboardState = vi.fn()
  const setProgramState = vi.fn()
  const socket = { emit: vi.fn() }
  const { result } = renderHook(() =>
    useSessionEndHandlers({
      flow: flow as never,
      resetSessionState: vi.fn(),
      persistence: {
        persistRemoteUpserts: persist,
        interruptPatientSession: vi.fn(),
      } as never,
      socket: socket as never,
      programState: 'started',
      activeExerciseData: {} as never,
      setProgramState,
      updatePatientDashboardState,
    }),
  )
  return { result, updatePatientDashboardState, setProgramState, socket }
}

beforeEach(() => vi.clearAllMocks())

describe('useSessionEndHandlers', () => {
  it('opens the Session Completed dialog for the running session', async () => {
    const { result, updatePatientDashboardState } = setup()

    await result.current.handleEndAck()

    expect(updatePatientDashboardState).toHaveBeenCalledWith(
      expect.objectContaining({
        completionSessionId: 'session-1',
        isDialogOpen: true,
      }),
    )
    expect(clientLog.info).toHaveBeenCalledWith(
      'console.session_end.received',
      expect.objectContaining({
        trigger: 'endAck',
        patientSessionId: 'session-1',
      }),
    )
  })

  // A second End/EndAck, a start whose save failed, or a program started
  // before a reload: no session id, so no dialog that nothing could close.
  it.each(['handleEnd', 'handleEndAck'] as const)(
    'leaves the dialog alone when %s arrives with no session',
    async (handler) => {
      const { result, updatePatientDashboardState, setProgramState } = setup({
        sessionId: '',
      })

      await result.current[handler]()

      expect(updatePatientDashboardState).not.toHaveBeenCalled()
      expect(setProgramState).toHaveBeenCalledWith(ProgramStatus.END)
      expect(clientLog.warn).toHaveBeenCalledWith(
        'console.session_end.no_session',
        { trigger: handler === 'handleEnd' ? 'end' : 'endAck' },
      )
    },
  )

  it('still acknowledges the headset End when there is no session', async () => {
    const { result, socket } = setup({ sessionId: '' })

    await result.current.handleEnd()

    expect(socket.emit).toHaveBeenCalled()
  })

  it('opens the dialog even when saving the last progress fails', async () => {
    const { result, updatePatientDashboardState } = setup({
      persist: vi.fn().mockRejectedValue(new Error('offline')),
    })

    await result.current.handleEnd()

    expect(updatePatientDashboardState).toHaveBeenCalledWith(
      expect.objectContaining({
        completionSessionId: 'session-1',
        isDialogOpen: true,
      }),
    )
    expect(notify.error).toHaveBeenCalledWith({
      key: 'toast.endProgressSaveFailed',
      ns: 'patient-dashboard',
    })
    expect(clientLog.error).toHaveBeenCalledWith(
      'console.session_end.progress_save.failed',
      expect.objectContaining({
        trigger: 'end',
        patientSessionId: 'session-1',
        errorMessage: 'offline',
      }),
    )
  })
})
