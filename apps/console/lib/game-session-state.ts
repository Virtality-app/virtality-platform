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
  /** The headset confirmed a pause and no resume since. */
  paused: boolean
  /** A pause or resume was sent and not yet acked. */
  pausePending: boolean
  /**
   * When a session picked back up after a reload started (epoch ms), so its
   * timer counts from there. `null` for a session this page opened.
   */
  sessionStartedAt: number | null
}

export type GameSessionAction =
  | { type: 'loadSent'; gameKey: string; gameTitle: string }
  | { type: 'loadAck' }
  | { type: 'unloadSent' }
  | { type: 'runStarted'; runNumber: number }
  | { type: 'runEnded'; run: GameRunEndPayload }
  | { type: 'unloadTimedOut' }
  /** `onGamePause` went out: a toggle, so it pauses or resumes. */
  | { type: 'pauseSent' }
  | { type: 'pauseAck' }
  | { type: 'pauseTimedOut' }
  | { type: 'reconnecting' }
  | { type: 'reconnected' }
  | { type: 'ended' }
  /** A reloaded console picked up the session the headset is still running. */
  | {
      type: 'resumed'
      gameKey: string
      gameTitle: string
      sessionStartedAt: number
      currentRunNumber: number | null
      runs: GameRunEndPayload[]
      paused: boolean
    }
  /** The headset said where it is (`onGameState`) after rejoining. */
  | {
      type: 'headsetSynced'
      currentRunNumber: number | null
      runs: GameRunEndPayload[]
      paused: boolean
    }

export const initialGameSessionState: GameSessionState = {
  status: 'idle',
  gameKey: null,
  gameTitle: null,
  unresponsive: false,
  reconnecting: false,
  currentRunNumber: null,
  runs: [],
  paused: false,
  pausePending: false,
  sessionStartedAt: null,
}

export function isGameSessionActive(status: GameSessionStatus): boolean {
  return status !== 'idle'
}

/** A game is on the headset, so runs can happen. */
export function isGameLoaded(status: GameSessionStatus): boolean {
  return status === 'loaded' || status === 'unloading'
}

/** Pause and resume: only a loaded game the console can reach, one at a time. */
export function canToggleGamePause(state: GameSessionState): boolean {
  return state.status === 'loaded' && !state.reconnecting && !state.pausePending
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
    case 'pauseSent':
      return canToggleGamePause(state)
        ? { ...state, pausePending: true }
        : state
    case 'pauseAck':
      // The wire is a toggle: each ack flips, even one that came after we
      // stopped waiting, because the headset did flip.
      if (!isGameLoaded(state.status)) return state
      return { ...state, paused: !state.paused, pausePending: false }
    case 'pauseTimedOut':
      return state.pausePending ? { ...state, pausePending: false } : state
    case 'reconnecting':
      return state.status === 'idle' ? state : { ...state, reconnecting: true }
    case 'reconnected':
      return state.reconnecting ? { ...state, reconnecting: false } : state
    case 'runStarted':
      if (!isGameLoaded(state.status)) return state
      return { ...state, currentRunNumber: action.runNumber }
    case 'runEnded': {
      if (!isGameLoaded(state.status)) return state
      return {
        ...state,
        currentRunNumber:
          state.currentRunNumber === action.run.runNumber
            ? null
            : state.currentRunNumber,
        runs: mergeRuns(state.runs, [action.run]),
      }
    }
    case 'resumed':
      if (state.status !== 'idle') return state
      return {
        ...initialGameSessionState,
        status: 'loaded',
        gameKey: action.gameKey,
        gameTitle: action.gameTitle,
        sessionStartedAt: action.sessionStartedAt,
        currentRunNumber: action.currentRunNumber,
        runs: mergeRuns([], action.runs),
        paused: action.paused,
      }
    case 'headsetSynced':
      if (!isGameLoaded(state.status)) return state
      return {
        ...state,
        currentRunNumber: action.currentRunNumber,
        runs: mergeRuns(state.runs, action.runs),
        // The headset's word beats ours. The wire keeps order: a pause the
        // headset handled before this answer was acked before it, and one
        // it handles after is acked after, so each ack still flips the
        // right state.
        paused: action.paused,
      }
  }
}

/** Runs by run number, in order; a run reported again replaces the old one. */
function mergeRuns(
  runs: GameRunEndPayload[],
  incoming: GameRunEndPayload[],
): GameRunEndPayload[] {
  const byNumber = new Map(runs.map((run) => [run.runNumber, run]))
  for (const run of incoming) byNumber.set(run.runNumber, run)
  return [...byNumber.values()].sort((a, b) => a.runNumber - b.runNumber)
}
