import type {
  GameRunEndPayload,
  GameStatePayload,
} from '@virtality/shared/types'

/** A Game Session the database still holds open on this headset. */
export type OpenGameSessionRecord = {
  id: string
  patientId: string
  gameId: string | null
  gameKey: string
  gameTitle: string
  startedAt: number
  /** Run numbers already saved. */
  savedRunNumbers: number[]
}

export type GameReconcileDecision = {
  /** The session to carry on with, and the runs the headset has that were never saved. */
  resume: {
    session: OpenGameSessionRecord
    currentRunNumber: number | null
    runs: GameRunEndPayload[]
    missedRuns: GameRunEndPayload[]
    /** The headset has the game paused. */
    paused: boolean
  } | null
  /** Sessions to close as interrupted: the headset is not running them. */
  close: string[]
  /** The headset runs a game no session here can take: unload it. */
  unloadHeadset: boolean
}

/**
 * After a reload, or when the headset rejoins while this page has no game,
 * compares what the headset has loaded (`onGameState`) with the sessions the
 * database still holds open on it. The headset is the truth: the newest
 * open session is picked back up only when it is the same game, for this
 * patient. Every other open session is closed, and a loaded game nothing can
 * take is unloaded.
 *
 * `open` is newest first, as the server returns it.
 */
export function decideGameReconcile(
  headset: GameStatePayload,
  open: OpenGameSessionRecord[],
  patientId: string,
): GameReconcileDecision {
  const newest = open[0]
  const resumable =
    headset.game != null &&
    newest != null &&
    newest.gameKey === headset.game &&
    newest.patientId === patientId
      ? newest
      : null

  if (!resumable) {
    return {
      resume: null,
      close: open.map((session) => session.id),
      unloadHeadset: headset.game != null,
    }
  }

  const saved = new Set(resumable.savedRunNumbers)
  return {
    resume: {
      session: resumable,
      currentRunNumber: headset.currentRunNumber,
      runs: headset.runs,
      missedRuns: headset.runs.filter((run) => !saved.has(run.runNumber)),
      paused: headset.paused,
    },
    close: open.slice(1).map((session) => session.id),
    unloadHeadset: false,
  }
}

export type LoadedGameSync =
  | {
      kind: 'sync'
      currentRunNumber: number | null
      runs: GameRunEndPayload[]
      paused: boolean
    }
  /** The headset no longer runs this game: the session is over. */
  | { kind: 'lost'; unloadHeadset: boolean }

/**
 * The headset rejoined while this page has a game loaded: carry on if it
 * still runs that game, otherwise end the session (and unload whatever other
 * game it has).
 */
export function decideLoadedGameSync(
  gameKey: string | null,
  headset: GameStatePayload,
): LoadedGameSync {
  if (headset.game != null && headset.game === gameKey) {
    return {
      kind: 'sync',
      currentRunNumber: headset.currentRunNumber,
      runs: headset.runs,
      paused: headset.paused,
    }
  }
  return { kind: 'lost', unloadHeadset: headset.game != null }
}
