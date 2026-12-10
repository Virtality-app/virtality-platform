import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { gameSessionFixture } from '@/lib/game-session-fixture'
import SessionTab from './session-tab'

const mocks = vi.hoisted(() => ({ viewing: null as unknown }))

vi.mock('@/i18n/use-client-t', () => ({
  useClientT: () => ({ t: (key: string) => key }),
}))
vi.mock('@virtality/react-query', () => ({
  usePatientSession: () => ({ data: mocks.viewing, isLoading: false }),
  usePatientSessions: () => ({ data: [], isPending: false }),
}))
vi.mock('@/hooks/use-patient-session-date-range', () => ({
  usePatientSessionDateRange: () => ({
    startDate: new Date(),
    endDate: new Date(),
    setStartDate: vi.fn(),
    setEndDate: vi.fn(),
    applyPreset: vi.fn(),
  }),
}))
vi.mock('./sessions-table', () => ({
  default: ({ onSessionSelect }: { onSessionSelect: (id: string) => void }) => (
    <button type='button' onClick={() => onSessionSelect('g')}>
      open
    </button>
  ),
}))
vi.mock('./sessions-overview', () => ({ SessionsOverview: () => null }))
vi.mock('./session-card', () => ({
  default: () => <div>exercise-card</div>,
}))
vi.mock('./immersive-session-card', () => ({
  default: () => <div>immersive-card</div>,
}))
vi.mock('./game-session-card', () => ({
  default: ({ game }: { game: unknown }) => (
    <div>{game ? 'game-card' : 'game-card-empty'}</div>
  ),
}))

afterEach(() => {
  cleanup()
  mocks.viewing = null
})

const openSession = async (session: unknown) => {
  mocks.viewing = session
  render(<SessionTab patientId='patient-1' />)
  fireEvent.click(screen.getByText('open'))
}

describe('SessionTab', () => {
  it('opens a Game Session on the game card', async () => {
    await openSession(gameSessionFixture('g', '2026-10-01T09:00:00.000Z'))
    expect(screen.getByText('game-card')).toBeTruthy()
    expect(screen.queryByText('exercise-card')).toBeNull()
  })

  it('never sends a Game Session without a game record to the exercise card', async () => {
    const session = gameSessionFixture('g', '2026-10-01T09:00:00.000Z')
    session.sessionGame = null
    await openSession(session)
    expect(screen.getByText('game-card-empty')).toBeTruthy()
    expect(screen.queryByText('exercise-card')).toBeNull()
  })
})
