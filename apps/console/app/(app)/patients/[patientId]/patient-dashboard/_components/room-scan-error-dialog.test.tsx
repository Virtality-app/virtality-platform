import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { RoomScan, RoomScanError } from '@/hooks/use-room-scan'
import { RoomScanErrorDialog } from './room-scan-error-dialog'
import { gameSessionValue, roomScanValue } from './game-test-fixtures'
import type { GameSessionValue } from '@/context/game-session-context'

const mocks = vi.hoisted(() => ({
  value: null as GameSessionValue | null,
  tour: { run: null as { step: string } | null, start: vi.fn() },
}))
vi.mock('@/context/game-session-context', () => ({
  useGameSessionContext: () => mocks.value,
}))
vi.mock('@/context/room-scan-tour-context', () => ({
  useRoomScanTour: () => mocks.tour,
}))

afterEach(() => {
  cleanup()
  mocks.tour.run = null
  vi.clearAllMocks()
})

function show(error: RoomScanError | null, over: Partial<RoomScan> = {}) {
  const roomScan = roomScanValue({
    error,
    dismissError: vi.fn(),
    checkAgain: vi.fn(),
    startScan: vi.fn(),
    ...over,
  })
  mocks.value = gameSessionValue({ roomScan })
  render(<RoomScanErrorDialog />)
  return roomScan
}

describe('RoomScanErrorDialog', () => {
  it('shows nothing without an error', () => {
    show(null)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('says what to do when the headset did not answer Scan room', () => {
    const roomScan = show({ kind: 'noAnswer' })
    expect(
      screen.getByRole('dialog', { name: 'The headset didn’t answer' }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'OK' }))
    expect(roomScan.dismissError).toHaveBeenCalled()
  })

  it('checks again when the headset never reported its room scan', () => {
    const roomScan = show({ kind: 'noStatus' })
    fireEvent.click(screen.getByRole('button', { name: 'Check again' }))
    expect(roomScan.dismissError).toHaveBeenCalled()
    expect(roomScan.checkAgain).toHaveBeenCalled()
  })

  it('offers the tour when a load was refused for no scan', () => {
    show({ kind: 'loadRefused', problem: 'noScan' })
    expect(
      screen.getByRole('dialog', { name: 'The headset has no room scan' }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Show me how' }))
    expect(mocks.tour.start).toHaveBeenCalled()
  })

  it('leaves the tour out when it is already running', () => {
    mocks.tour.run = { step: 'press' }
    show({ kind: 'noScanSaved' })
    expect(screen.queryByRole('button', { name: 'Show me how' })).toBeNull()
    expect(screen.getByRole('button', { name: 'OK' })).toBeInTheDocument()
  })

  it('offers Scan room when room access is off', () => {
    const roomScan = show({ kind: 'loadRefused', problem: 'noRoomAccess' })
    fireEvent.click(screen.getByRole('button', { name: 'Scan room' }))
    expect(roomScan.startScan).toHaveBeenCalled()
  })

  it('has copy for a refusal that names no problem', () => {
    show({ kind: 'loadRefused', problem: null })
    expect(
      screen.getByRole('dialog', { name: 'The room scan can’t be used here' }),
    ).toBeInTheDocument()
  })
})
