import { act, cleanup, renderHook } from '@testing-library/react'
import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { VRDevice } from '@/types/models'
import {
  ROOM_SCAN_AWAY_WAIT_MS,
  ROOM_STATUS_TIMEOUT_MS,
  SPACE_SETUP_ACK_TIMEOUT_MS,
  useRoomScan,
  type RoomScanOptions,
} from './use-room-scan'

const mocks = vi.hoisted(() => ({
  clientLogWarn: vi.fn(),
}))
vi.mock('@/lib/client-log', () => ({
  clientLog: { info: vi.fn(), warn: mocks.clientLogWarn, error: vi.fn() },
}))

function setup(
  options: RoomScanOptions = { headsetPresent: true, watching: false },
) {
  const socket = Object.assign(new EventEmitter(), { connected: true })
  const space = { StatusRequest: vi.fn(), SetupStart: vi.fn() }
  const device = {
    data: { id: 'device-1', deviceId: 'room-1' },
    socket,
    events: { space },
  } as unknown as VRDevice
  const hook = renderHook(
    (props: RoomScanOptions) => useRoomScan(device, props),
    {
      initialProps: options,
    },
  )
  return { socket, space, ...hook }
}

const status = (access: boolean, scanned: boolean | null) =>
  JSON.stringify({ access, scanned, usable: null })

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.clearAllMocks()
})

describe('useRoomScan', () => {
  it('asks for the status on mount and whenever the headset joins', () => {
    const { socket, space } = setup()
    expect(space.StatusRequest).toHaveBeenCalledTimes(1)
    act(() => void socket.emit('roomComplete'))
    expect(space.StatusRequest).toHaveBeenCalledTimes(2)
  })

  it('shows what the headset says, and no headset once it leaves', () => {
    const { socket, result, rerender } = setup()
    expect(result.current.view).toBe('checking')

    act(() => void socket.emit('spaceStatus', status(true, true)))
    expect(result.current.view).toBe('found')
    act(() => void socket.emit('spaceStatus', status(false, null)))
    expect(result.current.view).toBe('missing')

    act(() => void socket.emit('memberLeft'))
    rerender({ headsetPresent: false, watching: false })
    expect(result.current.view).toBe('noHeadset')
  })

  it('forgets the status when the console itself disconnects', () => {
    const { socket, result } = setup()
    act(() => void socket.emit('spaceStatus', status(true, true)))
    act(() => void socket.emit('disconnect'))
    expect(result.current.status).toBeNull()
  })

  // A status the parser refuses would otherwise leave no trace.
  it('logs a status it cannot read', () => {
    const { socket, result } = setup()
    act(() => void socket.emit('spaceStatus', '{"scanned":true}'))

    expect(result.current.view).toBe('checking')
    expect(mocks.clientLogWarn).toHaveBeenCalledWith(
      'console.room_scan.status.unparsed',
      { payload: '{"scanned":true}' },
    )
  })

  describe('while a game that needs a scan is chosen', () => {
    const watching = { headsetPresent: true, watching: true }

    it('stops checking after a while and says the headset did not answer', () => {
      const { result } = setup(watching)
      expect(result.current.view).toBe('checking')
      act(() => void vi.advanceTimersByTime(ROOM_STATUS_TIMEOUT_MS))
      expect(result.current.view).toBe('noStatus')
      expect(result.current.error).toEqual({ kind: 'noStatus' })
    })

    it('checks again on request', () => {
      const { result, space } = setup(watching)
      act(() => void vi.advanceTimersByTime(ROOM_STATUS_TIMEOUT_MS))
      const asked = space.StatusRequest.mock.calls.length
      act(() => result.current.checkAgain())
      expect(result.current.view).toBe('checking')
      expect(result.current.error).toBeNull()
      expect(space.StatusRequest.mock.calls.length).toBe(asked + 1)
    })

    it('does not time out once the headset answers', () => {
      const { socket, result } = setup(watching)
      act(() => void socket.emit('spaceStatus', status(true, false)))
      act(() => void vi.advanceTimersByTime(ROOM_STATUS_TIMEOUT_MS))
      expect(result.current.view).toBe('missing')
      expect(result.current.error).toBeNull()
    })
  })

  it('does not count a silent headset as an error when no game needs a scan', () => {
    const { result } = setup()
    act(() => void vi.advanceTimersByTime(ROOM_STATUS_TIMEOUT_MS))
    expect(result.current.error).toBeNull()
  })

  it('does not wait on a headset that is not in the room', () => {
    const { result } = setup({ headsetPresent: false, watching: true })
    act(() => void vi.advanceTimersByTime(ROOM_STATUS_TIMEOUT_MS))
    expect(result.current.view).toBe('noHeadset')
    expect(result.current.error).toBeNull()
  })

  // The card may be stale: a scan "found" while access was turned off since.
  it('says why a load was refused for the room, and asks again', () => {
    const { socket, space, result } = setup()
    expect(space.StatusRequest).toHaveBeenCalledTimes(1)

    act(
      () =>
        void socket.emit(
          'onGameLoadFailed',
          JSON.stringify({ reason: 'roomNotUsable', problem: 'noRoomAccess' }),
        ),
    )
    expect(space.StatusRequest).toHaveBeenCalledTimes(2)
    expect(result.current.error).toEqual({
      kind: 'loadRefused',
      problem: 'noRoomAccess',
    })

    act(() => result.current.dismissError())
    act(() => void socket.emit('onGameLoadFailed', '{"reason":"busy"}'))
    expect(space.StatusRequest).toHaveBeenCalledTimes(2)
    expect(result.current.error).toBeNull()
  })

  it('scans once the headset opens Space Setup, until it sends the new status', () => {
    const { socket, space, result } = setup()

    act(() => result.current.startScan())
    expect(space.SetupStart).toHaveBeenCalledTimes(1)
    expect(result.current.starting).toBe(true)
    act(() => void socket.emit('spaceSetupStartAck', '{"started":true}'))
    expect(result.current).toMatchObject({ starting: false, scanning: true })
    act(() => void socket.emit('spaceStatus', status(true, true)))
    expect(result.current).toMatchObject({ scanning: false, view: 'found' })
    expect(result.current.error).toBeNull()
  })

  it('says no scan was saved when Space Setup closes without one', () => {
    const { socket, result } = setup()
    act(() => result.current.startScan())
    act(() => void socket.emit('spaceSetupStartAck', '{"started":true}'))
    act(() => void socket.emit('spaceStatus', status(true, false)))
    expect(result.current.view).toBe('missing')
    expect(result.current.error).toEqual({ kind: 'noScanSaved' })
  })

  it('says the headset is busy when it refuses to scan', () => {
    const { socket, result } = setup()
    act(() => result.current.startScan())
    act(
      () =>
        void socket.emit(
          'spaceSetupStartAck',
          '{"started":false,"reason":"busy"}',
        ),
    )

    expect(result.current.scanning).toBe(false)
    expect(result.current.error).toEqual({ kind: 'busy' })
  })

  it('gives up waiting for an answer to the scan request', () => {
    const { result } = setup()
    act(() => result.current.startScan())
    act(() => void vi.advanceTimersByTime(SPACE_SETUP_ACK_TIMEOUT_MS))

    expect(result.current.starting).toBe(false)
    expect(result.current.error).toEqual({ kind: 'noAnswer' })
  })

  it('keeps scanning while a scanning headset is away, for a while', () => {
    const { socket, result } = setup()
    act(() => result.current.startScan())
    act(() => void socket.emit('spaceSetupStartAck', '{"started":true}'))
    act(() => void socket.emit('memberLeft'))

    act(() => void vi.advanceTimersByTime(ROOM_SCAN_AWAY_WAIT_MS - 1000))
    expect(result.current.scanning).toBe(true)
    act(() => void vi.advanceTimersByTime(1000))
    expect(result.current).toMatchObject({ scanning: false, status: null })
  })
})
