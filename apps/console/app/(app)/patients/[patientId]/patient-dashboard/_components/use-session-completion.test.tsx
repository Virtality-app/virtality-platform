import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useSessionCompletion } from './use-session-completion'

const mocks = vi.hoisted(() => ({
  completionSessionId: 'session-1' as string | null,
  completeSession: vi.fn(),
  isCompleting: false,
  deletePatientSession: vi.fn(),
  updatePatientDashboardState: vi.fn(),
  invalidateQueries: vi.fn(),
  clientLog: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
  notifyError: vi.fn(),
  track: vi.fn(),
}))

vi.mock('@virtality/react-query', () => ({
  getQueryClient: () => ({ invalidateQueries: mocks.invalidateQueries }),
  useORPC: () => ({
    patientSession: { list: { queryKey: () => ['sessions'] } },
    reusableProgram: { list: { key: () => ['programs'] } },
  }),
  usePatientSession: () => ({
    data: mocks.completionSessionId
      ? { id: mocks.completionSessionId, notes: null, sessionExercise: [] }
      : undefined,
  }),
  useReusableProgram: () => ({ data: undefined }),
  useCompleteSession: () => ({
    mutateAsync: mocks.completeSession,
    isPending: mocks.isCompleting,
  }),
  useDeletePatientSession: () => ({ mutate: mocks.deletePatientSession }),
}))
vi.mock('@/context/patient-dashboard-context', () => ({
  usePatientDashboard: () => ({
    patientId: 'patient-1',
    state: {
      isDialogOpen: true,
      completionSessionId: mocks.completionSessionId,
      exercises: [],
    },
    handler: {
      updatePatientDashboardState: mocks.updatePatientDashboardState,
    },
  }),
}))
vi.mock('@/lib/client-log', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/client-log')>()),
  clientLog: mocks.clientLog,
}))
vi.mock('@/lib/notify', () => ({ notify: { error: mocks.notifyError } }))
vi.mock('@/lib/analytics-contract', () => ({
  trackAnalyticsEvent: mocks.track,
}))

const closed = () =>
  expect(mocks.updatePatientDashboardState).toHaveBeenCalledWith({
    isDialogOpen: false,
    completionSessionId: null,
  })

const conflict = Object.assign(new Error('Patient session already completed'), {
  code: 'CONFLICT',
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  mocks.completionSessionId = 'session-1'
  mocks.isCompleting = false
})

async function finishWith(
  values: {
    methods?: string[]
    otherEnabled?: boolean
    otherText?: string
  } = {},
) {
  const { result } = renderHook(() => useSessionCompletion())
  act(() => {
    result.current.form.setValue('methods', values.methods ?? [])
    result.current.form.setValue('otherEnabled', values.otherEnabled ?? false)
    result.current.form.setValue('otherText', values.otherText ?? '')
  })
  await act(() => result.current.finish())
  return result
}

describe('useSessionCompletion finish', () => {
  it('saves the session and its therapies in one request', async () => {
    mocks.completeSession.mockResolvedValue({})

    await finishWith({ methods: ['therapy-heat'] })

    expect(mocks.completeSession).toHaveBeenCalledOnce()
    expect(mocks.completeSession).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'session-1',
        supplementalTherapies: {
          methods: ['therapy-heat'],
          otherEnabled: false,
          otherText: '',
        },
      }),
    )
    closed()
    expect(mocks.clientLog.info).toHaveBeenCalledWith(
      'console.session_completion.finish.completed',
      expect.objectContaining({
        patientSessionId: 'session-1',
        therapyCount: 1,
      }),
    )
  })

  it('keeps the dialog open, shows an error and logs it when the save fails', async () => {
    mocks.completeSession.mockRejectedValue(
      Object.assign(new Error('Failed to fetch'), { name: 'TypeError' }),
    )

    await finishWith()

    expect(mocks.updatePatientDashboardState).not.toHaveBeenCalled()
    expect(mocks.notifyError).toHaveBeenCalledWith({
      key: 'sessionDialog.finishFailed',
      ns: 'patient-dashboard',
    })
    expect(mocks.clientLog.error).toHaveBeenCalledWith(
      'console.session_completion.finish.failed',
      expect.objectContaining({
        patientSessionId: 'session-1',
        errorName: 'TypeError',
        errorMessage: 'Failed to fetch',
      }),
    )
    expect(mocks.track).not.toHaveBeenCalled()
  })

  it('can be retried after a failure', async () => {
    mocks.completeSession
      .mockRejectedValueOnce(new Error('Failed to fetch'))
      .mockResolvedValueOnce({})
    const { result } = renderHook(() => useSessionCompletion())

    await act(() => result.current.finish())
    await act(() => result.current.finish())

    expect(mocks.completeSession).toHaveBeenCalledTimes(2)
    closed()
  })

  // The first press saved everything but its answer was lost.
  it('closes the dialog when the session is already completed', async () => {
    mocks.completeSession.mockRejectedValue(conflict)

    await finishWith()

    closed()
    expect(mocks.notifyError).not.toHaveBeenCalled()
    expect(mocks.invalidateQueries).toHaveBeenCalled()
    expect(mocks.clientLog.warn).toHaveBeenCalledWith(
      'console.session_completion.finish.already_completed',
      expect.objectContaining({ patientSessionId: 'session-1' }),
    )
  })

  it('sends one request when Finish is pressed twice quickly', async () => {
    let resolve: (value: unknown) => void = () => {}
    mocks.completeSession.mockReturnValue(
      new Promise((done) => {
        resolve = done
      }),
    )
    const { result } = renderHook(() => useSessionCompletion())

    await act(async () => {
      const first = result.current.finish()
      const second = result.current.finish()
      // Let both presses get past validation before the save answers.
      await new Promise((tick) => setTimeout(tick, 0))
      resolve({})
      await Promise.all([first, second])
    })

    expect(mocks.completeSession).toHaveBeenCalledOnce()
  })

  it('closes instead of locking when there is no session id', async () => {
    mocks.completionSessionId = null

    await finishWith()

    expect(mocks.completeSession).not.toHaveBeenCalled()
    closed()
    expect(mocks.clientLog.warn).toHaveBeenCalledWith(
      'console.session_completion.finish.no_session',
      { patientId: 'patient-1' },
    )
  })
})

describe('useSessionCompletion discard', () => {
  it('closes instead of locking when there is no session id', () => {
    mocks.completionSessionId = null
    const { result } = renderHook(() => useSessionCompletion())

    act(() => result.current.discard())

    closed()
    expect(mocks.deletePatientSession).not.toHaveBeenCalled()
  })

  it('logs a failed delete', () => {
    const { result } = renderHook(() => useSessionCompletion())

    act(() => result.current.discard())
    const [, options] = mocks.deletePatientSession.mock.calls[0]
    options.onError(new Error('Failed to fetch'))

    expect(mocks.clientLog.error).toHaveBeenCalledWith(
      'console.session_completion.discard.failed',
      expect.objectContaining({
        patientSessionId: 'session-1',
        errorMessage: 'Failed to fetch',
      }),
    )
  })
})
