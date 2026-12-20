'use client'

import { createContext, useContext, type ReactNode } from 'react'
import { useGameSessionContext } from '@/context/game-session-context'
import { usePatientDashboard } from '@/context/patient-dashboard-context'
import {
  useRoomScanTourRun,
  type RoomScanTourControls,
} from '@/hooks/use-room-scan-tour-run'
import { isGameSessionActive } from '@/lib/game-session-state'

const RoomScanTourContext = createContext<RoomScanTourControls | null>(null)

/** The room scan tour, shared by its overlay and the Game card's Show me how. */
export function RoomScanTourProvider({ children }: { children: ReactNode }) {
  const { state: dashboard } = usePatientDashboard()
  const { selectedGame, state, roomScan } = useGameSessionContext()
  const tour = useRoomScanTourRun({
    roomScan,
    needed:
      dashboard.selectedMode === 'game' && selectedGame?.needsRoomScan === true,
    gameActive: isGameSessionActive(state.status),
  })

  return (
    <RoomScanTourContext.Provider value={tour}>
      {children}
    </RoomScanTourContext.Provider>
  )
}

export function useRoomScanTour(): RoomScanTourControls {
  const value = useContext(RoomScanTourContext)
  if (!value) {
    throw new Error('useRoomScanTour must be used within RoomScanTourProvider')
  }
  return value
}
