import { act, cleanup, renderHook } from '@testing-library/react'
import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { VRDevice } from '@/types/models'
import {
  ROOM_SCAN_AWAY_WAIT_MS,
  SPACE_SETUP_ACK_TIMEOUT_MS,
  useRoomScan,
} from './use-room-scan'

const mocks = vi.hoisted(() => ({
  notifyError: vi.fn(),
  clientLogWarn: vi.fn(),
}))
vi.mock('@/lib/notify', () => ({ notify: { error: mocks.notifyError } }))
vi.mock('@/lib/client-log', () => ({
  clientLog: { info: vi.fn(), warn: mocks.clientLogWarn, error: vi.fn() },
}))

function setup() {
  const socket = Object.assign(new EventEmitter(), { connected: true })
  const space = { StatusRequest: vi.fn(), SetupStart: vi.fn() }
  const device = {
    data: { id: 'device-1', deviceId: 'room-1' },
    socket,
    events: { space },
  } as unknown as VRDevice
  const hook = renderHook(() => useRoomScan(device))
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

  // The card may be stale: a scan "found" while access was turned off since.
  it('asks for the status again when a load is refused for the room', () => {
    const { socket, space } = setup()
    expect(space.StatusRequest).toHaveBeenCalledTimes(1)

    act(
      () =>
        void socket.emit(
          'onGameLoadFailed',
          JSON.stringify({ reason: 'roomNotUsable', problem: 'noRoomAccess' }),
        ),
    )
    expect(space.StatusRequest).toHaveBeenCalledTimes(2)

    act(() => void socket.emit('onGameLoadFailed', '{"reason":"busy"}'))
    expect(space.StatusRequest).toHaveBeenCalledTimes(2)
  })

  // This morning's "Room scan: unknown" was a status the parser refused,
  // with no trace anywhere.
  it('logs a status it cannot read', () => {
    const { socket, result } = setup()
    act(() => void socket.emit('spaceStatus', '{"scanned":true}'))

    expect(result.current.view).toBe('unknown')
    expect(mocks.clientLogWarn).toHaveBeenCalledWith(
      'console.room_scan.status.unparsed',
      { payload: '{"scanned":true}' },
    )
  })

  it('shows what the headset says, and unknown once it leaves', () => {
    const { socket, result } = setup()
    expect(result.current.view).toBe('unknown')

    act(() => void socket.emit('spaceStatus', status(true, true)))
    expect(result.current.view).toBe('found')
    act(() => void socket.emit('spaceStatus', status(false, null)))
    expect(result.current.view).toBe('missing')

    act(() => void socket.emit('memberLeft'))
    expect(result.current.view).toBe('unknown')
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
    expect(mocks.notifyError).toHaveBeenCalledWith({
      key: 'game.scan.busy',
      ns: 'patient-dashboard',
    })
  })

  it('gives up waiting for an answer to the scan request', () => {
    const { result } = setup()
    act(() => result.current.startScan())
    act(() => void vi.advanceTimersByTime(SPACE_SETUP_ACK_TIMEOUT_MS))

    expect(result.current.starting).toBe(false)
    expect(mocks.notifyError).toHaveBeenCalledWith({
      key: 'game.scan.noAnswer',
      ns: 'patient-dashboard',
    })
  })

  it('keeps scanning while a scanning headset is away, for a while', () => {
    const { socket, result } = setup()
    act(() => result.current.startScan())
    act(() => void socket.emit('spaceSetupStartAck', '{"started":true}'))
    act(() => void socket.emit('memberLeft'))

    act(() => void vi.advanceTimersByTime(ROOM_SCAN_AWAY_WAIT_MS - 1000))
    expect(result.current.scanning).toBe(true)
    act(() => void vi.advanceTimersByTime(1000))
    expect(result.current).toMatchObject({ scanning: false, view: 'unknown' })
  })
})
