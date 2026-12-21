import type { PatientDashboardValue } from '@/context/patient-dashboard-context'
import {
  isGameSessionActive,
  type GameSessionStatus,
} from '@/lib/game-session-state'
import {
  isImmersivePlaybackBlocking,
  type ImmersivePlaybackStatus,
} from '@/lib/immersive-video-playback-reducer'

export type DashboardProgramState =
  PatientDashboardValue['state']['programState']

export type DashboardSelectedMode =
  PatientDashboardValue['state']['selectedMode']

export function isDashboardMode(value: string): value is DashboardSelectedMode {
  return (
    value === 'main' ||
    value === 'free' ||
    value === 'immersive' ||
    value === 'game'
  )
}

export function isProgramModeSwitchLocked(
  programState: DashboardProgramState,
): boolean {
  return (
    programState === 'started' ||
    programState === 'paused' ||
    programState === 'launching'
  )
}

export function canEnterImmersiveMode(
  programState: DashboardProgramState,
): boolean {
  return programState === 'ready'
}

export function isLeavingImmersiveLocked(
  playbackStatus: ImmersivePlaybackStatus,
): boolean {
  return isImmersivePlaybackBlocking(playbackStatus)
}

export function canEnterGameMode(programState: DashboardProgramState): boolean {
  return programState === 'ready'
}

/** The mode can't change while a game is loading, loaded or unloading. */
export function isLeavingGameLocked(status: GameSessionStatus): boolean {
  return isGameSessionActive(status)
}

/**
 * A game on the headset belongs in Games mode. After a reload the session is
 * picked back up whatever mode the page opened in, and the mode selector is
 * locked while it runs, so the dashboard has to move there itself.
 */
export function shouldFollowActiveGame(
  status: GameSessionStatus,
  selectedMode: DashboardSelectedMode,
): boolean {
  return isGameSessionActive(status) && selectedMode !== 'game'
}
