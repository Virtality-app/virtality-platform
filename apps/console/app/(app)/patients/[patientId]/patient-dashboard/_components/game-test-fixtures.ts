import type { GameRunEndPayload } from '@virtality/shared/types'
import type {
  ConsoleGame,
  GameSessionValue,
} from '@/context/game-session-context'
import type { RoomScan } from '@/hooks/use-room-scan'
import { roomScanView } from '@/lib/room-scan-status'
import {
  initialGameSessionState,
  type GameSessionState,
} from '@/lib/game-session-state'

export const plankGame: ConsoleGame = {
  id: 'cat-1',
  gameKey: 'PlankObjectCatcher',
  title: 'Plank Object Catcher',
  description: 'Catch cubes from a plank.',
  needsRoomScan: true,
  thumbnailUrl: null,
}

export function gameRun(
  runNumber: number,
  overrides: Partial<GameRunEndPayload> = {},
): GameRunEndPayload {
  return {
    runNumber,
    score: 100 * runNumber,
    level: runNumber,
    bestCombo: 1,
    cubesPlaced: 1,
    bombsDefused: 0,
    bombsExploded: 0,
    runSec: 40,
    plankSec: 30,
    cutShort: false,
    ...overrides,
  }
}

export function gameState(
  overrides: Partial<GameSessionState> = {},
): GameSessionState {
  return {
    ...initialGameSessionState,
    gameKey: 'PlankObjectCatcher',
    gameTitle: 'Plank Object Catcher',
    ...overrides,
  }
}

export function gameSessionValue(
  overrides: Partial<GameSessionValue> = {},
): GameSessionValue {
  return {
    games: [plankGame],
    gamesLoaded: true,
    gamesLoading: false,
    gamesError: false,
    refetchGames: () => {},
    selectedGameId: null,
    setSelectedGameId: () => {},
    selectedGame: undefined,
    activeGame: undefined,
    state: initialGameSessionState,
    sessionElapsedSec: null,
    summary: {
      runCount: 0,
      completedRunCount: 0,
      totalPlankSec: 0,
      bestScore: null,
      bestPlankSec: null,
      bestLevel: null,
    },
    load: () => true,
    unload: () => {},
    togglePause: () => {},
    closeSession: () => {},
    roomScan: roomScanValue(),
    ...overrides,
  }
}

export function roomScanValue(overrides: Partial<RoomScan> = {}): RoomScan {
  const status = overrides.status ?? null
  return {
    status,
    view: roomScanView(status),
    scanning: false,
    starting: false,
    startScan: () => {},
    checkAgain: () => {},
    error: null,
    dismissError: () => {},
    ...overrides,
  }
}
