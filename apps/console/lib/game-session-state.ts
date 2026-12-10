import type { GameRunEndPayload } from '@virtality/shared/types'

/**
 * What the console knows about the Game on the headset. Only what the headset
 * confirmed counts: `loading` until the load ack, `unloading` until the end
 * ack.
 */
export type GameSessionStatus = 'idle' | 'loading' | 'loaded' | 'unloading'

export type GameSessionState = {
  status: GameSessionStatus
  /** The **Game ID** the headset was asked to load. */
  gameKey: string | null
  /** The title when Load was pressed, so the panel can't change under the physio. */
  gameTitle: string | null
  /** An unload went unanswered: the headset may be stuck or gone. */
  unresponsive: boolean
  /** The console's socket dropped; waiting for the headset to rejoin the room. */
  reconnecting: boolean
  /** The run the patient is in now (started, not yet ended). */
  currentRunNumber: number | null
  /** Finished **Game Runs**, in run order. */
  runs: GameRunEndPayload[]
}

export type GameSessionAction =
  | { type: 'loadSent'; gameKey: string; gameTitle: string }
  | { type: 'loadAck' }
  | { type: 'unloadSent' }
  | { type: 'runStarted'; runNumber: number }
  | { type: 'runEnded'; run: GameRunEndPayload }
  | { type: 'unloadTimedOut' }
  | { type: 'reconnecting' }
  | { type: 'reconnected' }
  | { type: 'ended' }

export const initialGameSessionState: GameSessionState = {
  status: 'idle',
  gameKey: null,
  gameTitle: null,
  unresponsive: false,
  reconnecting: false,
  currentRunNumber: null,
  runs: [],
}

export function isGameSessionActive(status: GameSessionStatus): boolean {
  return status !== 'idle'
}

/** A game is on the headset, so runs can happen. */
export function isGameLoaded(status: GameSessionStatus): boolean {
  return status === 'loaded' || status === 'unloading'
}

export function reduceGameSession(
  state: GameSessionState,
  action: GameSessionAction,
): GameSessionState {
  switch (action.type) {
    case 'loadSent':
      if (state.status !== 'idle') return state
      return {
        ...initialGameSessionState,
        status: 'loading',
        gameKey: action.gameKey,
        gameTitle: action.gameTitle,
      }
    case 'loadAck':
      // A repeated ack, or one nobody asked for, changes nothing.
      return state.status === 'loading' ? { ...state, status: 'loaded' } : state
    case 'ended':
      return initialGameSessionState
    case 'unloadSent':
      // Sending it again after a silence is "try again".
      if (state.status === 'unloading') return { ...state, unresponsive: false }
      return state.status === 'loading' || state.status === 'loaded'
        ? { ...state, status: 'unloading' }
        : state
    case 'unloadTimedOut':
      return state.status === 'unloading'
        ? { ...state, unresponsive: true }
        : state
    case 'reconnecting':
      return state.status === 'idle' ? state : { ...state, reconnecting: true }
    case 'reconnected':
      return state.reconnecting ? { ...state, reconnecting: false } : state
    case 'runStarted':
      if (!isGameLoaded(state.status)) return state
      return { ...state, currentRunNumber: action.runNumber }
    case 'runEnded': {
      if (!isGameLoaded(state.status)) return state
      const others = state.runs.filter(
        (run) => run.runNumber !== action.run.runNumber,
      )
      return {
        ...state,
        currentRunNumber:
          state.currentRunNumber === action.run.runNumber
            ? null
            : state.currentRunNumber,
        runs: [...others, action.run].sort((a, b) => a.runNumber - b.runNumber),
      }
    }
  }
}
