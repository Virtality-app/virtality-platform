import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GameRoomScan } from './game-room-scan'
import { roomScanValue } from './game-test-fixtures'
import type { RoomScan } from '@/hooks/use-room-scan'

afterEach(cleanup)

const status = (
  access: boolean,
  scanned: boolean | null,
  usable: boolean | null = null,
) => ({ access, scanned, usable })

function show(
  roomScan: Partial<RoomScan> = {},
  { gameActive = false, scanDisabled = false, onScan = vi.fn() } = {},
) {
  render(
    <GameRoomScan
      roomScan={roomScanValue(roomScan)}
      gameActive={gameActive}
      scanDisabled={scanDisabled}
      onScan={onScan}
    />,
  )
  return { onScan }
}

describe('GameRoomScan', () => {
  it('offers a rescan and says what it is for when the headset has a scan', () => {
    const { onScan } = show({ status: status(true, true) })
    expect(screen.getByText('Room scan found')).toBeInTheDocument()
    expect(
      screen.getByText(/Rescan if the room or furniture has changed/),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Rescan room' }))
    expect(onScan).toHaveBeenCalled()
  })

  it('says a rescan unloads the game while one is loaded', () => {
    show({ status: status(true, true) }, { gameActive: true })
    expect(
      screen.getByText(/Rescanning unloads the game first/),
    ).toBeInTheDocument()
  })

  it('explains a missing scan and leaves Scan room to the toolbar', () => {
    show({ status: status(true, false) })
    expect(screen.getByText('No room scan')).toBeInTheDocument()
    expect(screen.getByText(/needs a scan of the floor/)).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('offers a scan here while a game is loaded', () => {
    show({ status: status(true, false) }, { gameActive: true })
    expect(screen.getByRole('button', { name: 'Scan room' })).toBeEnabled()
  })

  it('offers to allow room access while a game is loaded', () => {
    const { onScan } = show(
      { status: status(false, null) },
      { gameActive: true },
    )
    expect(
      screen.getByText('Room access is off in the headset'),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Allow room access' }))
    expect(onScan).toHaveBeenCalled()
  })

  it('offers nothing to press when the status is unknown', () => {
    show()
    expect(screen.getByText('Room scan: unknown')).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('disables the scan while a load or unload is in flight', () => {
    show({ status: status(true, true) }, { scanDisabled: true })
    expect(screen.getByRole('button', { name: 'Rescan room' })).toBeDisabled()
  })

  it('shows the headset is scanning', () => {
    show({ status: status(true, true), scanning: true })
    expect(
      screen.getByText('Scanning in the headset: finish the steps there'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('warns when the room is not usable for the loaded game', () => {
    show({ status: status(true, true, false) })
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Room scan not usable here: clear the floor or rescan.',
    )
  })
})
