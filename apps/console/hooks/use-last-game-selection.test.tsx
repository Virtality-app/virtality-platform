import type { ReactNode } from 'react'
import { act, renderHook } from '@testing-library/react'
import { createStore, type Store } from 'tinybase'
import { Provider } from 'tinybase/ui-react'
import { describe, expect, it, vi } from 'vitest'
import { LAST_ACTIVITY_KIND } from '@virtality/shared/types'
import { useLastGameSelection } from './use-last-game-selection'

const plank = { id: 'game-plank' }

function lastActivity(store: Store, kind: string, id: string) {
  store.setRow('patients', 'p1', {
    lastActivityKind: kind,
    lastActivityId: id,
  })
}

function setup(
  store: Store,
  initial: { games: { id: string }[]; selectedGameId: string | null },
) {
  const setSelectedGameId = vi.fn()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <Provider store={store}>{children}</Provider>
  )
  const { rerender } = renderHook(
    (props: { games: { id: string }[]; selectedGameId: string | null }) =>
      useLastGameSelection({ patientId: 'p1', setSelectedGameId, ...props }),
    { wrapper, initialProps: initial },
  )
  return { setSelectedGameId, rerender }
}

describe('useLastGameSelection', () => {
  it("picks the patient's last game once the catalog has it", () => {
    const store = createStore()
    lastActivity(store, LAST_ACTIVITY_KIND.Game, plank.id)
    const { setSelectedGameId, rerender } = setup(store, {
      games: [],
      selectedGameId: null,
    })
    expect(setSelectedGameId).not.toHaveBeenCalled()

    rerender({ games: [plank], selectedGameId: null })
    expect(setSelectedGameId).toHaveBeenCalledWith(plank.id)
  })

  it('waits for the persisted store to load', () => {
    const store = createStore()
    const { setSelectedGameId } = setup(store, {
      games: [plank],
      selectedGameId: null,
    })
    expect(setSelectedGameId).not.toHaveBeenCalled()

    act(() => lastActivity(store, LAST_ACTIVITY_KIND.Game, plank.id))
    expect(setSelectedGameId).toHaveBeenCalledWith(plank.id)
  })

  it('keeps a game already picked, and does not pick again later', () => {
    const store = createStore()
    lastActivity(store, LAST_ACTIVITY_KIND.Game, plank.id)
    const { setSelectedGameId, rerender } = setup(store, {
      games: [plank, { id: 'game-other' }],
      selectedGameId: 'game-other',
    })
    rerender({ games: [plank, { id: 'game-other' }], selectedGameId: null })

    expect(setSelectedGameId).not.toHaveBeenCalled()
  })

  it('ignores a program, or a game no longer in the catalog', () => {
    const store = createStore()
    lastActivity(store, LAST_ACTIVITY_KIND.Program, 'program-1')
    const first = setup(store, { games: [plank], selectedGameId: null })
    expect(first.setSelectedGameId).not.toHaveBeenCalled()

    const other = createStore()
    lastActivity(other, LAST_ACTIVITY_KIND.Game, 'game-gone')
    const second = setup(other, { games: [plank], selectedGameId: null })
    expect(second.setSelectedGameId).not.toHaveBeenCalled()
  })
})
