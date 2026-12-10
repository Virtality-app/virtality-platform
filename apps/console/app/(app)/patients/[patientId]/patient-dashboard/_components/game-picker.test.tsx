import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { GamePicker } from './game-picker'
import { gameSessionValue, gameState, plankGame } from './game-test-fixtures'
import type { GameSessionValue } from '@/context/game-session-context'

const mocks = vi.hoisted(() => ({ value: null as GameSessionValue | null }))
vi.mock('@/context/game-session-context', () => ({
  useGameSessionContext: () => mocks.value,
}))

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false
  Element.prototype.scrollIntoView ??= () => {}
})
afterEach(cleanup)

function open(overrides: Partial<GameSessionValue>) {
  mocks.value = gameSessionValue(overrides)
  render(<GamePicker />)
  fireEvent.click(screen.getByRole('combobox'))
}

describe('GamePicker', () => {
  it('lists published games with the room-scan hint and selects one', () => {
    const setSelectedGameId = vi.fn()
    open({ setSelectedGameId })
    expect(screen.getByText('Needs a room scan')).toBeInTheDocument()
    fireEvent.click(screen.getByText(plankGame.title))
    expect(setSelectedGameId).toHaveBeenCalledWith('cat-1')
  })

  it('says it is loading, not that there are no games', () => {
    open({ games: [], gamesLoading: true })
    expect(screen.getByText('Loading games…')).toBeInTheDocument()
    expect(screen.queryByText(/No games/)).not.toBeInTheDocument()
  })

  it('offers a retry when the list failed', () => {
    const refetchGames = vi.fn()
    open({ games: [], gamesError: true, refetchGames })
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(refetchGames).toHaveBeenCalled()
    expect(screen.queryByText(/No games/)).not.toBeInTheDocument()
  })

  it('shows the true empty state', () => {
    open({ games: [] })
    expect(screen.getByText('No games are available yet.')).toBeInTheDocument()
  })

  it('is locked while a game is loaded', () => {
    mocks.value = gameSessionValue({ state: gameState({ status: 'loaded' }) })
    render(<GamePicker />)
    expect(screen.getByRole('combobox')).toBeDisabled()
  })
})
