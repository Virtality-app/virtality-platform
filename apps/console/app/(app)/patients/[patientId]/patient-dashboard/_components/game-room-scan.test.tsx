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
  {
    gameActive = false,
    scanDisabled = false,
    onScan = vi.fn(),
    onShowGuide,
  }: {
    gameActive?: boolean
    scanDisabled?: boolean
    onScan?: () => void
    onShowGuide?: () => void
  } = {},
) {
  render(
    <GameRoomScan
      roomScan={roomScanValue(roomScan)}
      gameActive={gameActive}
      scanDisabled={scanDisabled}
      onScan={onScan}
      onShowGuide={onShowGuide}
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

  it('treats room access off as no scan', () => {
    const { onScan } = show(
      { status: status(false, null) },
      { gameActive: true },
    )
    expect(screen.getByText('No room scan')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Scan room' }))
    expect(onScan).toHaveBeenCalled()
  })

  it('offers Show me how when there is no scan', () => {
    const onShowGuide = vi.fn()
    show({ status: status(true, false) }, { onShowGuide })
    fireEvent.click(screen.getByRole('button', { name: 'Show me how' }))
    expect(onShowGuide).toHaveBeenCalled()
  })

  it('offers Show me how while the headset scans', () => {
    show(
      { status: status(true, true), scanning: true },
      { onShowGuide: vi.fn() },
    )
    expect(
      screen.getByRole('button', { name: 'Show me how' }),
    ).toBeInTheDocument()
  })

  it('leaves Show me how out when there is a scan', () => {
    show({ status: status(true, true) }, { onShowGuide: vi.fn() })
    expect(screen.queryByRole('button', { name: 'Show me how' })).toBeNull()
  })

  it('says it is checking while the headset has not answered yet', () => {
    show()
    expect(screen.getByText('Checking the room scan…')).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('asks to connect the headset when there is none', () => {
    show({ view: 'noHeadset' })
    expect(
      screen.getByText('Connect the headset to check its room scan.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('offers Check again when the headset did not answer', () => {
    const checkAgain = vi.fn()
    show({ view: 'noStatus', checkAgain })
    expect(
      screen.getByText('The headset didn’t report its room scan'),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Check again' }))
    expect(checkAgain).toHaveBeenCalled()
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
