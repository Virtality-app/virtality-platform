import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createTestI18n } from '@/i18n/test-i18n'
import { gameRunFixture, gameSessionFixture } from '@/lib/game-session-fixture'
import GameSessionCard from './game-session-card'

const mocks = vi.hoisted(() => ({
  gameList: { data: undefined, isPending: true } as {
    data?: { games: { id: string; thumbnailUrl: string | null }[] }
    isPending: boolean
  },
}))
const instance = createTestI18n('en')

vi.mock('@/i18n/use-client-t', async () => {
  const { useTranslation } = await import('react-i18next')
  return {
    useClientT: (ns: string | string[]) =>
      useTranslation(ns, { i18n: instance }),
  }
})
vi.mock('@virtality/react-query', () => ({
  useGameList: () => mocks.gameList,
  useUserName: () => ({ data: 'Dr. Lee' }),
}))
vi.mock('@/hooks/use-date-fns-locale', () => ({
  useDateFnsLocale: () => undefined,
}))

afterEach(() => {
  cleanup()
  mocks.gameList = { data: undefined, isPending: true }
})

const renderCard = (session: ReturnType<typeof gameSessionFixture>) =>
  render(
    <GameSessionCard
      session={session}
      game={session.sessionGame ?? null}
      onBack={vi.fn()}
    />,
  )

describe('GameSessionCard', () => {
  it('shows the best score with its run number and the highest level', () => {
    renderCard(
      gameSessionFixture('g', '2026-10-01T09:00:00.000Z', {
        runs: [
          gameRunFixture(1, { score: 100, level: 1 }),
          gameRunFixture(2, { score: 500, level: 3 }),
          gameRunFixture(3, { score: 900, level: 9, cutShort: true }),
        ],
      }),
    )
    expect(screen.getByText('500 (run 2)')).toBeTruthy()
    expect(screen.getByText('Highest level:')).toBeTruthy()
    expect(
      screen.getByText('Highest level:').parentElement?.textContent,
    ).toContain('3')
    expect(screen.getByText('Cut short')).toBeTruthy()
  })

  it('says the patient did not take position when there are no runs', () => {
    renderCard(
      gameSessionFixture('g', '2026-10-01T09:00:00.000Z', { runs: [] }),
    )
    expect(screen.getByText('No runs in this session')).toBeTruthy()
    expect(screen.queryByText(/\(run \d+\)/)).toBeNull()
    expect(screen.getAllByText('—').length).toBeGreaterThan(0)
  })

  it('has no best figures when every run was cut short', () => {
    renderCard(
      gameSessionFixture('g', '2026-10-01T09:00:00.000Z', {
        runs: [gameRunFixture(1, { cutShort: true })],
      }),
    )
    expect(screen.queryByText(/\(run \d+\)/)).toBeNull()
    for (const label of ['Best score:', 'Highest level:', 'Best Plank Time:']) {
      expect(screen.getByText(label).parentElement?.textContent).toContain('—')
    }
    expect(screen.queryByText('Best')).toBeNull()
    expect(screen.getByText('Cut short')).toBeTruthy()
  })

  it('shows Not in catalog only once the list loaded without the game', () => {
    const session = gameSessionFixture('g', '2026-10-01T09:00:00.000Z')
    const { unmount } = renderCard(session)
    expect(screen.queryByText('Not in catalog')).toBeNull()
    unmount()

    mocks.gameList = { data: { games: [] }, isPending: false }
    renderCard(session)
    expect(screen.getByText('Not in catalog')).toBeTruthy()
  })

  it('does not say Not in catalog when the list failed to load', () => {
    mocks.gameList = { data: undefined, isPending: false }
    renderCard(gameSessionFixture('g', '2026-10-01T09:00:00.000Z'))
    expect(screen.queryByText('Not in catalog')).toBeNull()
  })

  it('renders a degraded card for a session without a game record', () => {
    const session = gameSessionFixture('g', '2026-10-01T09:00:00.000Z')
    render(<GameSessionCard session={session} game={null} onBack={vi.fn()} />)
    expect(screen.getByText('No runs in this session')).toBeTruthy()
  })
})
