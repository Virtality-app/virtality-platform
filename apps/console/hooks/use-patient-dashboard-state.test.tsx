import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { DashboardMode, PatientLocalData } from '@/types/models'

const remembered: { mode: DashboardMode | null } = { mode: null }

vi.mock('@virtality/react-query', () => ({
  useAvatar: () => ({ data: undefined }),
  useMap: () => ({ data: undefined }),
  useReusablePrograms: () => ({ data: undefined }),
  usePatient: () => ({ data: undefined }),
}))

vi.mock('@/hooks/use-recent-session-program', () => ({
  useRecentSessionProgram: () => {},
}))

vi.mock('@/hooks/use-remembered-dashboard-mode', () => ({
  useRememberedDashboardMode: () => ({
    rememberedMode: remembered.mode,
    rememberMode: vi.fn(),
  }),
}))

import usePatientDashboardState from './use-patient-dashboard-state'

const props = {
  patientId: 'p1',
  patientLocalData: {} as PatientLocalData,
}

describe('usePatientDashboardState mode restore', () => {
  beforeEach(() => {
    remembered.mode = null
  })

  it('restores the remembered mode once the persisted store loads', () => {
    const { result, rerender } = renderHook(() =>
      usePatientDashboardState(props),
    )
    expect(result.current.state.selectedMode).toBe('main')

    remembered.mode = 'immersive'
    rerender()
    expect(result.current.state.selectedMode).toBe('immersive')
  })

  it('restores Games mode, so a reload lands back on the Games card', () => {
    const { result, rerender } = renderHook(() =>
      usePatientDashboardState(props),
    )
    remembered.mode = 'game'
    rerender()
    expect(result.current.state.selectedMode).toBe('game')
  })

  it('keeps a mode chosen before the persisted store loads', () => {
    const { result, rerender } = renderHook(() =>
      usePatientDashboardState(props),
    )
    // A Launch Intent for a Game picks Games mode on arrival…
    act(() => result.current.handler.setSelectedMode('game'))
    expect(result.current.state.selectedMode).toBe('game')

    // …and the store loading afterwards must not send it back.
    remembered.mode = 'main'
    rerender()
    expect(result.current.state.selectedMode).toBe('game')
  })
})
