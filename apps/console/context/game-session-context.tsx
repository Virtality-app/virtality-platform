'use client'

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useGameList } from '@virtality/react-query'
import { summarizeGameRuns } from '@virtality/shared/utils'
import { usePatientDashboard } from '@/context/patient-dashboard-context'
import { useGameSession, type GameLoadRequest } from '@/hooks/use-game-session'
import { useLastGameSelection } from '@/hooks/use-last-game-selection'
import { useImmersiveSessionTimer } from '@/hooks/use-immersive-session-timer'
import { useVrHeadsetPresence } from '@/hooks/use-vr-headset-presence'
import { useRoomScan, type RoomScan } from '@/hooks/use-room-scan'
import type { GameSessionState } from '@/lib/game-session-state'

type GameListData = NonNullable<ReturnType<typeof useGameList>['data']>
export type ConsoleGame = GameListData['games'][number]

export type GameSessionValue = {
  games: ConsoleGame[]
  gamesLoaded: boolean
  gamesLoading: boolean
  gamesError: boolean
  refetchGames: () => void
  selectedGameId: string | null
  setSelectedGameId: (gameId: string | null) => void
  selectedGame: ConsoleGame | undefined
  /** The game on the headset (or loading), by its **Game ID**. */
  activeGame: ConsoleGame | undefined
  state: GameSessionState
  /** Seconds since the headset confirmed the load; `null` until then. */
  sessionElapsedSec: number | null
  summary: ReturnType<typeof summarizeGameRuns>
  load: (request: GameLoadRequest) => boolean
  unload: () => void
  /** Pause a loaded game, or resume a paused one. */
  togglePause: () => void
  /** After a silent unload: close the session as interrupted. */
  closeSession: () => void
  /** The headset's room scan, for games that need one. */
  roomScan: RoomScan
}

const GameSessionContext = createContext<GameSessionValue | null>(null)

export function GameSessionProvider({ children }: { children: ReactNode }) {
  const { state: dashboard, patientId } = usePatientDashboard()
  const { data, isSuccess, isLoading, isError, refetch } = useGameList()
  const games = useMemo(() => data?.games ?? [], [data?.games])
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null)
  useLastGameSelection({ patientId, games, selectedGameId, setSelectedGameId })
  const headsetPresent = useVrHeadsetPresence(dashboard.selectedDevice)
  const roomScan = useRoomScan(dashboard.selectedDevice, {
    headsetPresent,
    watching:
      dashboard.selectedMode === 'game' &&
      games.find((game) => game.id === selectedGameId)?.needsRoomScan === true,
  })
  const { state, load, unload, togglePause, closeSession } = useGameSession(
    dashboard.selectedDevice,
    patientId,
  )
  const sessionElapsedSec = useImmersiveSessionTimer(
    state.status === 'loaded' || state.status === 'unloading',
    state.sessionStartedAt,
  )

  const value: GameSessionValue = {
    games,
    gamesLoaded: isSuccess,
    gamesLoading: isLoading,
    gamesError: isError,
    refetchGames: () => void refetch(),
    selectedGameId,
    setSelectedGameId,
    selectedGame: games.find((game) => game.id === selectedGameId),
    activeGame: games.find((game) => game.gameKey === state.gameKey),
    state,
    sessionElapsedSec,
    summary: summarizeGameRuns(state.runs),
    load,
    unload,
    togglePause,
    closeSession,
    roomScan,
  }

  return (
    <GameSessionContext.Provider value={value}>
      {children}
    </GameSessionContext.Provider>
  )
}

export function useGameSessionContext(): GameSessionValue {
  const ctx = useContext(GameSessionContext)
  if (!ctx) {
    throw new Error(
      'useGameSessionContext must be used within GameSessionProvider',
    )
  }
  return ctx
}
