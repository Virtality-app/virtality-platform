import i18next from '@/i18n/i18next'
import type { DashboardMode } from '@/types/models'
import type { DashboardProgramState } from '@/lib/patient-dashboard-session-launch'

/** Query params the home dashboard's Session Picker sets when handing off. */
export const LAUNCH_QUERY_PARAM = 'launch'
export const QUICK_START_QUERY_PARAM = 'quickstart'
export const MODE_QUERY_PARAM = 'mode'
export const GAME_QUERY_PARAM = 'game'
/** `mode` value of a Games launch: `?launch=1&mode=games&game=<Game.id>`. */
export const GAMES_MODE_QUERY_VALUE = 'games'

/** How long an armed launch waits for the gate to open before giving up. */
export const AUTO_LAUNCH_TIMEOUT_MS = 30_000

export type LaunchIntent = {
  /** Connect to the remembered headset and start treatment once ready. */
  launch: boolean
  /** Open the Quick Start dialog on arrival. */
  quickStart: boolean
  /**
   * Load this Game (its catalog `Game.id`) in Games mode instead of starting
   * a program. Only read from the URL together with `launch=1&mode=games`.
   */
  gameId?: string | null
}

export function parseLaunchIntent(params: {
  get: (key: string) => string | null
}): LaunchIntent & { gameId: string | null; gamesMode: boolean } {
  const launch = params.get(LAUNCH_QUERY_PARAM) === '1'
  const isGames = params.get(MODE_QUERY_PARAM) === GAMES_MODE_QUERY_VALUE
  return {
    launch,
    quickStart: params.get(QUICK_START_QUERY_PARAM) === '1',
    gameId: (launch && isGames && params.get(GAME_QUERY_PARAM)) || null,
    gamesMode: launch && isGames,
  }
}

export function buildLaunchHref(
  patientId: string,
  intent: LaunchIntent,
): string {
  const params = new URLSearchParams()
  if (intent.launch) params.set(LAUNCH_QUERY_PARAM, '1')
  if (intent.launch && intent.gameId) {
    params.set(MODE_QUERY_PARAM, GAMES_MODE_QUERY_VALUE)
    params.set(GAME_QUERY_PARAM, intent.gameId)
  }
  if (intent.quickStart) params.set(QUICK_START_QUERY_PARAM, '1')
  const query = params.toString()
  return `/patients/${patientId}/patient-dashboard${query ? `?${query}` : ''}`
}

export type AutoLaunchGate = {
  selectedMode: DashboardMode
  inQuickStart: boolean
  exerciseCount: number
  treatmentLaunchReady: boolean
  missingSettings: boolean
  programState: DashboardProgramState
}

export type AutoLaunchStep = 'launch' | 'wait' | 'abort'

/**
 * `launch` the first moment every manual-Start precondition holds; `abort`
 * when the clinician has already started something themselves; otherwise
 * keep waiting (headset connecting, Quick Start dialog still open, …).
 */
export function resolveAutoLaunchStep(gate: AutoLaunchGate): AutoLaunchStep {
  if (gate.programState !== 'ready') return 'abort'
  if (gate.selectedMode !== 'main') return 'wait'
  if (gate.inQuickStart) return 'wait'
  if (gate.exerciseCount === 0) return 'wait'
  if (gate.missingSettings) return 'wait'
  if (!gate.treatmentLaunchReady) return 'wait'
  return 'launch'
}

/** The waiting clock only runs while the clinician is not busy in Quick Start. */
export function autoLaunchClockRunning(
  gate: Pick<AutoLaunchGate, 'inQuickStart'>,
): boolean {
  return !gate.inQuickStart
}

/** Translation keys in `patient-dashboard`. */
export const AUTO_LAUNCH_GAVE_UP = {
  noExercises: 'autoLaunch.gaveUp.noExercises',
  missingSettings: 'autoLaunch.gaveUp.missingSettings',
  notReady: 'autoLaunch.gaveUp.notReady',
} as const

/** Why an armed launch gave up; `launchError` is the manual-Start message, if any. */
export function resolveAutoLaunchGaveUpMessage(
  gate: AutoLaunchGate,
  launchError: string | null,
): string {
  if (gate.exerciseCount === 0)
    return i18next.t(AUTO_LAUNCH_GAVE_UP.noExercises)
  if (gate.missingSettings)
    return i18next.t(AUTO_LAUNCH_GAVE_UP.missingSettings)
  return launchError ?? i18next.t(AUTO_LAUNCH_GAVE_UP.notReady)
}

export type GameAutoLaunchGate = {
  selectedMode: DashboardMode
  programState: DashboardProgramState
  /** The Games list has loaded. */
  gamesLoaded: boolean
  /** The intended Game is in the published list. */
  gameExists: boolean
  /** The intended Game is the one chosen in the picker. */
  gameSelected: boolean
  /** Nothing is loading or loaded yet. */
  gameIdle: boolean
  /** Console connected, headset present, entitlement allows (`canLaunchVr`). */
  launchReady: boolean
}

export type GameAutoLaunchStep = AutoLaunchStep | 'unavailable'

/**
 * Like `resolveAutoLaunchStep` for a Game: `launch` the first moment the
 * Load button would be enabled; `abort` once the clinician has started
 * something; `unavailable` when the Game is not (or no longer) published.
 */
export function resolveGameAutoLaunchStep(
  gate: GameAutoLaunchGate,
): GameAutoLaunchStep {
  if (gate.programState !== 'ready' || !gate.gameIdle) return 'abort'
  if (gate.selectedMode !== 'game') return 'wait'
  if (!gate.gamesLoaded) return 'wait'
  if (!gate.gameExists) return 'unavailable'
  if (!gate.gameSelected) return 'wait'
  if (!gate.launchReady) return 'wait'
  return 'launch'
}

/** Translation keys in `patient-dashboard`. */
export const GAME_AUTO_LAUNCH_NO_GAME = 'autoLaunch.gaveUp.noGame'
export const GAME_AUTO_LAUNCH_UNAVAILABLE = 'autoLaunch.gaveUp.gameUnavailable'

export function resolveGameAutoLaunchGaveUpMessage(
  launchError: string | null,
): string {
  return launchError ?? i18next.t(AUTO_LAUNCH_GAVE_UP.notReady)
}
