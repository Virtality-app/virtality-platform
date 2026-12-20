import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useStartSessionPicker } from './use-start-session-picker'
import type { HomeDashboardData } from './use-home-dashboard-data'

const mocks = vi.hoisted(() => ({
  search: new URLSearchParams(),
  row: {} as Record<string, string>,
  games: {
    data: undefined as { games: { id: string }[] } | undefined,
    isError: false,
    isFetching: false,
    isLoading: true,
    refetch: () => Promise.resolve(),
  },
  store: { setCell: vi.fn(), delCell: vi.fn() },
  push: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: mocks.push }),
  useSearchParams: () => mocks.search,
}))
vi.mock('tinybase/ui-react', () => ({
  useRow: () => mocks.row,
  useStore: () => mocks.store,
}))
vi.mock('@virtality/react-query', () => ({
  useGameList: () => mocks.games,
}))
vi.mock('@/lib/analytics-contract', () => ({ trackAnalyticsEvent: vi.fn() }))

const data = {
  isLoading: false,
  patients: [{ id: 'p1', name: 'Maria' }],
  programs: [{ id: 'rp1', name: 'Shoulder A', exercises: [] }],
  devices: [],
  presenceById: {},
  summary: { lastSession: { patientId: 'p1' } },
} as unknown as HomeDashboardData

const game = (id: string) => ({ id, title: id })

// These cover the picker with Games on; they are off by default.
beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_GAMES_ENABLED', 'true')
})

afterEach(() => {
  vi.unstubAllEnvs()
  cleanup()
  mocks.search = new URLSearchParams()
  mocks.row = {}
  mocks.games.data = undefined
  mocks.games.isError = false
  mocks.games.isLoading = true
  vi.clearAllMocks()
})

const lastActivityGame = () => {
  mocks.row = {
    lastProgram: 'rp1',
    lastActivityKind: 'GAME',
    lastActivityId: 'g1',
  }
}

describe('useStartSessionPicker Last Activity', () => {
  it('opens the Games tab on a remembered game once the list arrives', () => {
    lastActivityGame()
    const { result, rerender } = renderHook(() => useStartSessionPicker(data))

    // Nothing is guessed while the games load.
    expect(result.current.selection.gameId).toBeNull()
    expect(result.current.selection.programId).toBeNull()

    mocks.games.data = { games: [game('g1')] }
    mocks.games.isLoading = false
    rerender()

    expect(result.current.selection.gameId).toBe('g1')
    expect(result.current.tab).toBe('game')
  })

  it('falls back to the Last Used Program when the remembered game was unpublished', () => {
    lastActivityGame()
    const { result, rerender } = renderHook(() => useStartSessionPicker(data))

    mocks.games.data = { games: [game('other')] }
    mocks.games.isLoading = false
    rerender()

    expect(result.current.selection.programId).toBe('rp1')
    expect(result.current.selection.gameId).toBeNull()
    expect(result.current.tab).toBe('program')
  })

  it('does not trust a remembered game when the list failed to load', () => {
    lastActivityGame()
    mocks.games.isError = true
    mocks.games.isLoading = false
    const { result } = renderHook(() => useStartSessionPicker(data))

    expect(result.current.selection.gameId).toBeNull()
    expect(result.current.selection.programId).toBe('rp1')
    expect(result.current.gamesError).toBe(true)
  })

  it('keeps what the clinician picked when the game list arrives later', () => {
    lastActivityGame()
    const { result, rerender } = renderHook(() => useStartSessionPicker(data))

    act(() => result.current.selectProgram('rp1'))
    mocks.games.data = { games: [game('g1')] }
    mocks.games.isLoading = false
    rerender()

    expect(result.current.selection.programId).toBe('rp1')
    expect(result.current.selection.gameId).toBeNull()
  })
})

describe('useStartSessionPicker tabs', () => {
  it('drops the other kind of pick when switching tabs', () => {
    lastActivityGame()
    mocks.games.data = { games: [game('g1')] }
    mocks.games.isLoading = false
    const { result } = renderHook(() => useStartSessionPicker(data))
    expect(result.current.selection.gameId).toBe('g1')

    act(() => result.current.setTab('program'))

    expect(result.current.tab).toBe('program')
    expect(result.current.selection.gameId).toBeNull()
    expect(result.current.returnTo).not.toContain('game=')
  })
})

describe('useStartSessionPicker first render', () => {
  it('is on Games from the first render of a patient whose Last Activity is a game', () => {
    lastActivityGame()
    // The games are still loading.
    const { result } = renderHook(() => useStartSessionPicker(data))

    expect(result.current.selection.patientId).toBe('p1')
    expect(result.current.tab).toBe('game')
    expect(result.current.gamesLoading).toBe(true)
  })

  it('stays on Programs for a remembered game when Games are off', () => {
    vi.stubEnv('NEXT_PUBLIC_GAMES_ENABLED', 'false')
    lastActivityGame()
    const { result } = renderHook(() => useStartSessionPicker(data))

    expect(result.current.tab).toBe('program')
    expect(result.current.selection.gameId).toBeNull()
  })

  it('goes back to Programs once the game proves unpublished', () => {
    lastActivityGame()
    const { result, rerender } = renderHook(() => useStartSessionPicker(data))
    mocks.games.data = { games: [] }
    mocks.games.isLoading = false
    rerender()

    expect(result.current.tab).toBe('program')
  })

  it('stays on Games when a click on the active tab is the clinician choosing it', () => {
    lastActivityGame()
    const { result, rerender } = renderHook(() => useStartSessionPicker(data))
    act(() => result.current.setTab('game'))
    mocks.games.data = { games: [] }
    mocks.games.isLoading = false
    rerender()

    expect(result.current.tab).toBe('game')
  })
})

describe('useStartSessionPicker round trip', () => {
  it('keeps the Games tab opened with no game picked', () => {
    mocks.search = new URLSearchParams('patient=p1&device=d1&what=games')
    mocks.row = { lastProgram: 'rp1' }
    mocks.games.data = { games: [game('g1')] }
    mocks.games.isLoading = false
    const { result } = renderHook(() => useStartSessionPicker(data))

    expect(result.current.tab).toBe('game')
    expect(result.current.selection.programId).toBeNull()
    expect(result.current.selection.gameId).toBeNull()
  })
})

describe('useStartSessionPicker without Last Activity', () => {
  it('preselects the Last Used Program on Programs, as before', () => {
    mocks.row = { lastProgram: 'rp1' }
    mocks.games.data = { games: [game('g1')] }
    mocks.games.isLoading = false
    const { result } = renderHook(() => useStartSessionPicker(data))

    expect(result.current.tab).toBe('program')
    expect(result.current.selection.programId).toBe('rp1')
    expect(result.current.selection.gameId).toBeNull()
  })

  it('does not wait for the game list to preselect the program', () => {
    mocks.row = { lastProgram: 'rp1' }
    const { result } = renderHook(() => useStartSessionPicker(data))

    expect(result.current.selection.programId).toBe('rp1')
  })
})

describe('useStartSessionPicker picking keeps the tab', () => {
  it('stays on Games when a game is clicked, even the remembered one', () => {
    lastActivityGame()
    mocks.games.data = { games: [game('g1'), game('g2')] }
    mocks.games.isLoading = false
    const { result } = renderHook(() => useStartSessionPicker(data))
    expect(result.current.tab).toBe('game')

    act(() => result.current.selectGame('g1'))
    expect(result.current.tab).toBe('game')
    expect(result.current.selection.gameId).toBe('g1')

    act(() => result.current.selectGame('g2'))
    expect(result.current.tab).toBe('game')
    expect(result.current.selection.gameId).toBe('g2')
  })

  it('stays on Programs when a program is clicked', () => {
    mocks.row = { lastProgram: 'rp1' }
    mocks.games.data = { games: [game('g1')] }
    mocks.games.isLoading = false
    const { result } = renderHook(() => useStartSessionPicker(data))

    act(() => result.current.selectProgram('rp1'))
    expect(result.current.tab).toBe('program')
    expect(result.current.selection.programId).toBe('rp1')
  })

  it('moves to Programs when a program is picked from a remembered game', () => {
    lastActivityGame()
    mocks.games.data = { games: [game('g1')] }
    mocks.games.isLoading = false
    const { result } = renderHook(() => useStartSessionPicker(data))

    act(() => result.current.selectProgram('rp1'))
    expect(result.current.tab).toBe('program')
    expect(result.current.selection.gameId).toBeNull()
  })
})

describe('useStartSessionPicker launching a game', () => {
  const device = {
    devices: [{ data: { id: 'd1', name: 'Room A' } }],
    presenceById: { d1: 'online' },
  }
  const withDevice = { ...data, ...device } as unknown as HomeDashboardData

  it('waits for the catalog to confirm a game seeded from the URL', () => {
    mocks.search = new URLSearchParams('patient=p1&game=g1&device=d1')
    const { result, rerender } = renderHook(() =>
      useStartSessionPicker(withDevice),
    )
    expect(result.current.selection.gameId).toBe('g1')
    expect(result.current.canLaunch).toBe(false)

    mocks.games.data = { games: [game('g1')] }
    mocks.games.isLoading = false
    rerender()
    expect(result.current.canLaunch).toBe(true)
  })

  it('does not launch a seeded game the catalog does not list', () => {
    mocks.search = new URLSearchParams('patient=p1&game=gone&device=d1')
    mocks.games.data = { games: [game('g1')] }
    mocks.games.isLoading = false
    const { result } = renderHook(() => useStartSessionPicker(withDevice))

    expect(result.current.canLaunch).toBe(false)
  })
})
