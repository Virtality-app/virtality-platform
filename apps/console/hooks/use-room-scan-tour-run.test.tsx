import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { RoomScan } from '@/hooks/use-room-scan'
import { roomScanView } from '@/lib/room-scan-status'
import {
  useRoomScanTourRun,
  type RoomScanTourInput,
} from './use-room-scan-tour-run'

const mocks = vi.hoisted(() => ({
  videoUrl: 'https://cdn.example/guides/room-scan.mp4' as string | null,
  track: vi.fn(),
}))

vi.mock('@virtality/react-query', () => ({
  useGameGuide: () => ({
    data: mocks.videoUrl ? { cdnUrl: mocks.videoUrl } : null,
  }),
}))
vi.mock('@/lib/analytics-contract', () => ({
  trackAnalyticsEvent: mocks.track,
}))

const scan = (
  scanned: boolean | null,
  over: Partial<RoomScan> = {},
): RoomScan => {
  const status =
    scanned === null ? null : { access: true, scanned, usable: null }
  return {
    status,
    view: roomScanView(status),
    scanning: false,
    starting: false,
    startScan: () => {},
    checkAgain: () => {},
    error: null,
    dismissError: () => {},
    ...over,
  }
}

const input = (over: Partial<RoomScanTourInput> = {}): RoomScanTourInput => ({
  roomScan: scan(false),
  needed: true,
  gameActive: false,
  ...over,
})

function setup(initial: RoomScanTourInput) {
  return renderHook((props: RoomScanTourInput) => useRoomScanTourRun(props), {
    initialProps: initial,
  })
}

describe('useRoomScanTourRun', () => {
  beforeEach(() => {
    mocks.videoUrl = 'https://cdn.example/guides/room-scan.mp4'
    mocks.track.mockClear()
  })

  it('starts by itself when the headset reports no scan', () => {
    const { result } = setup(input())
    expect(result.current.run?.step).toBe('press')
    expect(mocks.track).toHaveBeenCalledWith('guided_tour_started', {
      tour_id: 'roomScan',
      start_step: 0,
    })
  })

  it('waits while the room scan is unknown or found, or no game needs it', () => {
    expect(setup(input({ roomScan: scan(null) })).result.current.run).toBeNull()
    expect(setup(input({ roomScan: scan(true) })).result.current.run).toBeNull()
    expect(setup(input({ needed: false })).result.current.run).toBeNull()
  })

  it('follows the headset to the video, the headset step and ready', () => {
    const { result, rerender } = setup(input())
    rerender(input({ roomScan: scan(false, { starting: true }) }))
    expect(result.current.run?.step).toBe('video')
    expect(result.current.videoUrl).toBe(
      'https://cdn.example/guides/room-scan.mp4',
    )
    act(() => result.current.nextFromVideo())
    rerender(input({ roomScan: scan(false, { scanning: true }) }))
    expect(result.current.run?.step).toBe('headset')
    rerender(input({ roomScan: scan(true) }))
    expect(result.current.run?.step).toBe('ready')
  })

  it('leaves the video out when there is no guide video', () => {
    mocks.videoUrl = null
    const { result, rerender } = setup(input())
    rerender(input({ roomScan: scan(false, { starting: true }) }))
    expect(result.current.run?.step).toBe('headset')
  })

  it('does not start again by itself after Skip, but Show me how does', () => {
    const { result, rerender } = setup(input())
    act(() => result.current.skip())
    expect(result.current.run).toBeNull()
    rerender(input({ roomScan: scan(false) }))
    expect(result.current.run).toBeNull()
    act(() => result.current.start())
    expect(result.current.run?.step).toBe('press')
  })

  it('completes when the game loads on the last step', () => {
    const { result, rerender } = setup(input())
    rerender(input({ roomScan: scan(true) }))
    expect(result.current.run?.step).toBe('ready')
    rerender(input({ roomScan: scan(true), gameActive: true }))
    expect(result.current.run).toBeNull()
    expect(mocks.track).toHaveBeenCalledWith('guided_tour_completed', {
      tour_id: 'roomScan',
      step_count: 4,
    })
  })

  it('ends when the physio leaves Games mode or picks another game', () => {
    const { result, rerender } = setup(input())
    rerender(input({ needed: false }))
    expect(result.current.run).toBeNull()
    expect(mocks.track).toHaveBeenCalledWith(
      'guided_tour_dismissed',
      expect.objectContaining({ tour_id: 'roomScan', reason: 'left_page' }),
    )
  })
})
