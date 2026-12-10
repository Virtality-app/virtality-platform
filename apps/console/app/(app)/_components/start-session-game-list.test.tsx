import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import StartSessionGameList from './start-session-game-list'
import StartSessionWhatTabs from './start-session-what-tabs'
import type { StartSessionPicker } from './use-start-session-picker'

const game = {
  id: 'g1',
  gameKey: 'PlankObjectCatcher',
  title: 'Plank Object Catcher',
  description: 'Hold a plank and catch the cubes.',
  needsRoomScan: true,
  thumbnailUrl: null,
}

const picker = (over: Partial<StartSessionPicker> = {}) =>
  ({
    games: [game],
    gamesLoading: false,
    selection: {
      patientId: 'p1',
      programId: null,
      gameId: null,
      deviceId: null,
    },
    selectGame: vi.fn(),
    lastGameId: null,
    ...over,
  }) as unknown as StartSessionPicker

afterEach(cleanup)

describe('StartSessionGameList', () => {
  it('lists a game with its description and room-scan hint, and selects it', () => {
    const p = picker()
    render(<StartSessionGameList picker={p} />)

    expect(screen.getByText('Hold a plank and catch the cubes.')).toBeTruthy()
    expect(screen.getByText('Needs a room scan')).toBeTruthy()
    fireEvent.click(screen.getByRole('option', { name: /plank object/i }))
    expect(p.selectGame).toHaveBeenCalledWith('g1')
  })

  it('marks the last used game', () => {
    render(<StartSessionGameList picker={picker({ lastGameId: 'g1' })} />)
    expect(screen.getByText('Last used')).toBeTruthy()
  })

  it('says so when no game is published', () => {
    render(<StartSessionGameList picker={picker({ games: [] })} />)
    expect(screen.getByText(/no games yet/i)).toBeTruthy()
  })
})

describe('StartSessionWhatTabs', () => {
  it('switches between Programs and Games', () => {
    const onChange = vi.fn()
    render(<StartSessionWhatTabs tab='program' onChange={onChange} />)

    expect(
      screen
        .getByRole('tab', { name: 'Programs' })
        .getAttribute('aria-selected'),
    ).toBe('true')
    fireEvent.click(screen.getByRole('tab', { name: 'Games' }))
    expect(onChange).toHaveBeenCalledWith('game')
  })
})
