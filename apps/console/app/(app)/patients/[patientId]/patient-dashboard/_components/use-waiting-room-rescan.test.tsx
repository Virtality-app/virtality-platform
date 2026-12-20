import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { GameSessionStatus } from '@/lib/game-session-state'
import type { RoomScanView } from '@/lib/room-scan-status'
import { useWaitingRoomRescan } from './use-waiting-room-rescan'

function setup(status: GameSessionStatus, view: RoomScanView = 'found') {
  const unload = vi.fn()
  const startScan = vi.fn()
  const hook = renderHook(
    (props: { status: GameSessionStatus; view: RoomScanView }) =>
      useWaitingRoomRescan({
        status: props.status,
        unload,
        roomScan: { view: props.view, startScan },
      }),
    { initialProps: { status, view } },
  )
  return { ...hook, unload, startScan }
}

describe('useWaitingRoomRescan', () => {
  it('scans at once from the waiting room', () => {
    const { result, startScan, unload } = setup('idle')
    act(() => result.current.requestScan())
    expect(startScan).toHaveBeenCalledTimes(1)
    expect(result.current.confirmOpen).toBe(false)
    expect(unload).not.toHaveBeenCalled()
  })

  it('asks first with a game loaded, and does nothing if the physio keeps playing', () => {
    const { result, startScan, unload } = setup('loaded')
    act(() => result.current.requestScan())
    expect(result.current.confirmOpen).toBe(true)

    act(() => result.current.cancel())
    expect(result.current.confirmOpen).toBe(false)
    expect(unload).not.toHaveBeenCalled()
    expect(startScan).not.toHaveBeenCalled()
  })

  it('unloads, then scans once the headset is back in the waiting room', () => {
    const { result, rerender, startScan, unload } = setup('loaded')
    act(() => result.current.requestScan())
    act(() => result.current.confirm())
    expect(unload).toHaveBeenCalledTimes(1)
    expect(startScan).not.toHaveBeenCalled()

    rerender({ status: 'unloading', view: 'found' })
    expect(startScan).not.toHaveBeenCalled()
    rerender({ status: 'idle', view: 'found' })
    expect(startScan).toHaveBeenCalledTimes(1)

    // Only once: a later return to idle does not scan again.
    rerender({ status: 'loading', view: 'found' })
    rerender({ status: 'idle', view: 'found' })
    expect(startScan).toHaveBeenCalledTimes(1)
  })

  it('does not scan if the headset left during the unload', () => {
    const { result, rerender, startScan } = setup('loaded')
    act(() => result.current.requestScan())
    act(() => result.current.confirm())
    rerender({ status: 'idle', view: 'noHeadset' })
    expect(startScan).not.toHaveBeenCalled()
  })
})
