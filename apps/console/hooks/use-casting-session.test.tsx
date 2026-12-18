import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { VRDevice } from '@/types/models'
import type { CastingStatus } from '@/hooks/use-casting-handshake'
import { useCastingSession } from './use-casting-session'

const mocks = vi.hoisted(() => ({
  status: 'idle' as CastingStatus,
  startCasting: vi.fn(async () => {}),
  restartCasting: vi.fn(async () => {}),
  track: vi.fn(),
}))
vi.mock('@/hooks/use-casting-handshake', () => ({
  useCastingHandshake: () => ({
    status: mocks.status,
    startCasting: mocks.startCasting,
    restartCasting: mocks.restartCasting,
    stopCasting: vi.fn(),
    videoRef: { current: null },
  }),
}))
vi.mock('@/lib/analytics-contract', () => ({
  trackAnalyticsEvent: mocks.track,
}))

const device = {
  data: { id: 'device-1' },
  socket: {},
} as unknown as VRDevice

const trackedEvents = () => mocks.track.mock.calls.map(([name]) => name)

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  mocks.status = 'idle'
})

describe('useCastingSession', () => {
  it('starts casting as soon as the panel opens on a connected headset', () => {
    renderHook(() => useCastingSession(device, true))

    expect(mocks.startCasting).toHaveBeenCalledOnce()
    expect(trackedEvents()).toEqual(['casting_started'])
  })

  it('waits for the headset to connect, then starts', () => {
    const { rerender } = renderHook(
      ({ connected }) => useCastingSession(device, connected),
      { initialProps: { connected: false } },
    )
    expect(mocks.startCasting).not.toHaveBeenCalled()

    rerender({ connected: true })
    expect(mocks.startCasting).toHaveBeenCalledOnce()
  })

  it('starts only once while the stream comes up', () => {
    const { rerender } = renderHook(() => useCastingSession(device, true))
    mocks.status = 'requesting'
    rerender()
    mocks.status = 'connected'
    rerender()

    expect(mocks.startCasting).toHaveBeenCalledOnce()
  })

  it('retry restarts the stream and records a stop and a start', () => {
    const { result } = renderHook(() => useCastingSession(device, true))
    mocks.track.mockClear()

    act(() => result.current.retry())

    expect(mocks.restartCasting).toHaveBeenCalledOnce()
    expect(trackedEvents()).toEqual(['casting_stopped', 'casting_started'])
  })

  it('records the stop when the panel closes', () => {
    const { unmount } = renderHook(() => useCastingSession(device, true))
    mocks.track.mockClear()

    unmount()

    expect(trackedEvents()).toEqual(['casting_stopped'])
    expect(mocks.track.mock.calls[0]![1]).toMatchObject({
      enabled: false,
      device_id: 'device-1',
    })
  })

  it('records nothing when the panel closes before a cast started', () => {
    const { unmount } = renderHook(() => useCastingSession(device, false))
    unmount()

    expect(mocks.track).not.toHaveBeenCalled()
  })
})
