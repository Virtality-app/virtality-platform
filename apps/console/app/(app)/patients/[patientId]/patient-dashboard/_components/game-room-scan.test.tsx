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
  { scanDisabled = false, onScan = vi.fn() } = {},
) {
  render(
    <GameRoomScan
      roomScan={roomScanValue(roomScan)}
      scanDisabled={scanDisabled}
      onScan={onScan}
    />,
  )
  return { onScan }
}

describe('GameRoomScan', () => {
  it('offers a rescan when the headset has a scan', () => {
    const { onScan } = show({ status: status(true, true) })
    expect(screen.getByText('Room scan found')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Rescan' }))
    expect(onScan).toHaveBeenCalled()
  })

  it('offers a scan when the headset has none', () => {
    show({ status: status(true, false) })
    expect(screen.getByText('No room scan')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Scan room' })).toBeEnabled()
  })

  it('offers to allow room access when the headset has none', () => {
    const { onScan } = show({ status: status(false, null) })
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
    expect(screen.getByRole('button', { name: 'Rescan' })).toBeDisabled()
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
