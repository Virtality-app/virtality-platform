import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createTestI18n } from '@/i18n/test-i18n'
import { gameRunFixture } from '@/lib/game-session-fixture'
import GameSessionRunsTable from './game-session-runs-table'

const instance = createTestI18n('en')

vi.mock('@/i18n/use-client-t', async () => {
  const { useTranslation } = await import('react-i18next')
  return {
    useClientT: (ns: string | string[]) =>
      useTranslation(ns, { i18n: instance }),
  }
})

afterEach(cleanup)

describe('GameSessionRunsTable', () => {
  it('shows every run, flags the best one and the cut-short one', () => {
    const { container } = render(
      <GameSessionRunsTable
        runs={[
          gameRunFixture(1, { score: 100 }),
          gameRunFixture(2, { score: 500 }),
          gameRunFixture(3, { score: 900, cutShort: true }),
        ]}
      />,
    )

    expect(screen.getAllByRole('row')).toHaveLength(4)
    expect(screen.getByText('Best')).toBeTruthy()
    expect(screen.getByText('Cut short')).toBeTruthy()
    expect(container.querySelectorAll('[data-best]')).toHaveLength(1)
    expect(container.querySelector('[data-best]')?.textContent).toContain('500')
  })

  it('labels Plank Time and never calls it the run length', () => {
    render(<GameSessionRunsTable runs={[gameRunFixture(1)]} />)
    expect(screen.getByText('Plank Time')).toBeTruthy()
    expect(screen.getByText('Run time')).toBeTruthy()
    expect(screen.getByText(/not the length of the run/)).toBeTruthy()
  })

  it('says so when the patient never took position', () => {
    render(<GameSessionRunsTable runs={[]} />)
    expect(screen.getByText('No runs in this session')).toBeTruthy()
    expect(screen.getByText(/didn't take position/)).toBeTruthy()
    expect(screen.queryByRole('table')).toBeNull()
  })
})
