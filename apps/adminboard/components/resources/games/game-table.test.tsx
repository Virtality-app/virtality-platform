import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { GameAdminRow } from '@/lib/game-admin-row'
import { gameRowActions } from '@/lib/game-admin-row'

function fixture(
  overrides: Partial<GameAdminRow> & Pick<GameAdminRow, 'id' | 'state'>,
): GameAdminRow {
  return {
    gameKey: `Game_${overrides.id}`,
    title: `Title ${overrides.id}`,
    description: null,
    thumbnailUrl: null,
    needsRoomScan: false,
    gameIdFixed: false,
    firstPublishedAt: null,
    publishedAt: null,
    createdAt: new Date('2026-09-12T12:00:00.000Z'),
    updatedAt: new Date('2026-09-12T12:00:00.000Z'),
    ...overrides,
  }
}

const rows: GameAdminRow[] = [
  fixture({ id: 'draft', state: 'Draft' }),
  fixture({
    id: 'published',
    state: 'Published',
    needsRoomScan: true,
    gameIdFixed: true,
  }),
  fixture({ id: 'unpublished', state: 'Unpublished', gameIdFixed: true }),
]

vi.mock('@virtality/react-query', () => ({
  useGameCatalog: () => ({ data: rows, isPending: false, refetch: vi.fn() }),
  useCreateGame: () => ({ mutateAsync: vi.fn() }),
  useUpdateGame: () => ({ mutateAsync: vi.fn() }),
  useSetGameThumbnail: () => ({ mutateAsync: vi.fn() }),
  usePublishGame: () => ({ mutate: vi.fn(), isPending: false }),
  useUnpublishGame: () => ({ mutateAsync: vi.fn() }),
  useDeleteGame: () => ({ mutateAsync: vi.fn() }),
}))

import GameTable from './game-table'

describe('GameTable', () => {
  afterEach(() => {
    cleanup()
  })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders a Game State badge for each game', () => {
    render(<GameTable />)

    const badges = screen.getAllByTestId('game-state-badge')
    expect(badges.map((badge) => badge.textContent)).toEqual([
      'Draft',
      'Published',
      'Unpublished',
    ])
  })

  it('shows Game ID, title and whether a room scan is needed', () => {
    render(<GameTable />)

    expect(screen.getByText('Game_published')).toBeTruthy()
    expect(screen.getByText('Title published')).toBeTruthy()
    expect(screen.getByText('Yes')).toBeTruthy()
  })

  it('offers row actions for each Game State', () => {
    render(<GameTable />)

    const lists = screen.getAllByTestId('game-row-actions')
    expect(lists.map((list) => list.textContent)).toEqual(
      rows.map((row) => gameRowActions(row).join(', ')),
    )
  })
})
