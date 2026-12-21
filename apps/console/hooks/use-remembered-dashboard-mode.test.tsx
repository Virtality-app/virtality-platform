import type { ReactNode } from 'react'
import { act, renderHook } from '@testing-library/react'
import { createStore } from 'tinybase'
import { Provider } from 'tinybase/ui-react'
import { describe, expect, it } from 'vitest'
import { useRememberedDashboardMode } from './use-remembered-dashboard-mode'

function setup() {
  const store = createStore()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <Provider store={store}>{children}</Provider>
  )
  const { result } = renderHook(() => useRememberedDashboardMode('p1'), {
    wrapper,
  })
  return { store, result }
}

describe('useRememberedDashboardMode', () => {
  it('remembers Games like any other mode', () => {
    const { store, result } = setup()
    act(() => result.current.rememberMode('game'))

    expect(store.getCell('patients', 'p1', 'lastDashboardMode')).toBe('game')
    expect(result.current.rememberedMode).toBe('game')
  })

  it('reads nothing for a value this build does not know', () => {
    const { store, result } = setup()
    act(() => {
      store.setCell('patients', 'p1', 'lastDashboardMode', 'arcade')
    })

    expect(result.current.rememberedMode).toBeNull()
  })
})
