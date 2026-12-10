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
  /** The run the patient is in now (started, not yet ended). */
  currentRunNumber: number | null
  /** Finished **Game Runs**, in run order. */
  runs: GameRunEndPayload[]
}

export type GameSessionAction =
  | { type: 'loadSent'; gameKey: string }
  | { type: 'loadAck' }
  | { type: 'unloadSent' }
  | { type: 'runStarted'; runNumber: number }
  | { type: 'runEnded'; run: GameRunEndPayload }
  | { type: 'ended' }

export const initialGameSessionState: GameSessionState = {
  status: 'idle',
  gameKey: null,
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
      }
    case 'loadAck':
      // A repeated ack, or one nobody asked for, changes nothing.
      return state.status === 'loading' ? { ...state, status: 'loaded' } : state
    case 'ended':
      return initialGameSessionState
    case 'unloadSent':
      return state.status === 'loading' || state.status === 'loaded'
        ? { ...state, status: 'unloading' }
        : state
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
