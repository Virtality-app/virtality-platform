import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { summarizeGameRuns } from '@virtality/shared/utils'
import { GamePanel } from './game-panel'
import {
  gameRun,
  gameSessionValue,
  gameState,
  plankGame,
  roomScanValue,
} from './game-test-fixtures'
import type { GameSessionValue } from '@/context/game-session-context'
import type { GameSessionState } from '@/lib/game-session-state'

const mocks = vi.hoisted(() => ({ value: null as GameSessionValue | null }))
vi.mock('@/context/game-session-context', () => ({
  useGameSessionContext: () => mocks.value,
}))
vi.mock('@/context/room-scan-tour-context', () => ({
  useRoomScanTour: () => ({ run: null, start: vi.fn() }),
}))

afterEach(cleanup)

function show(
  state: Partial<GameSessionState>,
  overrides: Partial<GameSessionValue> = {},
) {
  const full = gameState(state)
  mocks.value = gameSessionValue({
    selectedGame: plankGame,
    activeGame: full.status === 'idle' ? undefined : plankGame,
    summary: summarizeGameRuns(full.runs),
    state: full,
    ...overrides,
  })
  render(<GamePanel />)
}

describe('GamePanel', () => {
  it('shows the chosen game with no live status while idle', () => {
    show({})
    expect(screen.getByText('Plank Object Catcher')).toBeInTheDocument()
    expect(screen.queryByText('Loaded')).not.toBeInTheDocument()
  })

  it('shows loading until the headset confirms', () => {
    show({ status: 'loading' })
    expect(screen.getByText('Loading on the headset…')).toBeInTheDocument()
  })

  it('shows loaded with the timer and waits for a run', () => {
    show({ status: 'loaded' }, { sessionElapsedSec: 65 })
    expect(screen.getByText('Loaded')).toBeInTheDocument()
    expect(screen.getByRole('timer')).toHaveTextContent('1:05')
    expect(
      screen.getByText('Waiting for the patient to start a run.'),
    ).toBeInTheDocument()
  })

  it('shows the run in progress', () => {
    show({ status: 'loaded', currentRunNumber: 2 })
    expect(screen.getByText('Run 2 in progress')).toBeInTheDocument()
    expect(
      screen.queryByText('Waiting for the patient to start a run.'),
    ).not.toBeInTheDocument()
  })

  it('shows a paused game, and does not say it waits for a run', () => {
    show({ status: 'loaded', paused: true })
    expect(screen.getByText('Paused')).toBeInTheDocument()
    expect(
      screen.queryByText('Waiting for the patient to start a run.'),
    ).not.toBeInTheDocument()
  })

  it('shows the paused run', () => {
    show({ status: 'loaded', paused: true, currentRunNumber: 2 })
    expect(screen.getByText('Run 2 paused')).toBeInTheDocument()
  })

  it('shows finished runs with best-of that ignore a cut-short run', () => {
    show({
      status: 'loaded',
      runs: [gameRun(1), gameRun(2, { score: 900, cutShort: true })],
    })
    expect(screen.getByText('Cut short')).toBeInTheDocument()
    expect(screen.getByText('Best score').nextSibling).toHaveTextContent('100')
  })

  it('shows unloading', () => {
    show({ status: 'unloading' })
    expect(screen.getByText('Unloading…')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()
  })

  it('offers try again and end session when the headset is not responding', () => {
    const unload = vi.fn()
    const closeSession = vi.fn()
    show({ status: 'unloading', unresponsive: true }, { unload, closeSession })
    expect(screen.getByText("The headset isn't responding")).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    fireEvent.click(screen.getByRole('button', { name: 'End session' }))
    expect(unload).toHaveBeenCalled()
    expect(closeSession).toHaveBeenCalled()
  })

  it('shows reconnecting while the console socket is down', () => {
    show({ status: 'loaded', reconnecting: true })
    expect(screen.getByText('Reconnecting to the headset…')).toBeInTheDocument()
  })

  it('keeps the title from Load even if the catalog changes', () => {
    show(
      { status: 'loaded', gameTitle: 'Original title' },
      { activeGame: { ...plankGame, title: 'Renamed' } },
    )
    expect(screen.getByText('Original title')).toBeInTheDocument()
    expect(screen.queryByText('Renamed')).not.toBeInTheDocument()
  })

  it('shows the room scan for a game that needs one', () => {
    show({})
    expect(screen.getByText('Checking the room scan…')).toBeInTheDocument()
  })

  it('leaves the room scan out for a game that does not need one', () => {
    const game = { ...plankGame, needsRoomScan: false }
    show({}, { selectedGame: game })
    expect(
      screen.queryByText('Checking the room scan…'),
    ).not.toBeInTheDocument()
  })

  it('asks to go back to the waiting room before a rescan with a game loaded', () => {
    const unload = vi.fn()
    const startScan = vi.fn()
    show(
      { status: 'loaded', currentRunNumber: 2 },
      {
        unload,
        roomScan: roomScanValue({
          status: { access: true, scanned: true, usable: true },
          startScan,
        }),
      },
    )

    fireEvent.click(screen.getByRole('button', { name: 'Rescan room' }))
    expect(
      screen.getByText('Go back to the waiting room to rescan?'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/The run in progress is saved as cut short\./),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Unload and rescan' }))
    expect(unload).toHaveBeenCalled()
    expect(startScan).not.toHaveBeenCalled()
  })
})
