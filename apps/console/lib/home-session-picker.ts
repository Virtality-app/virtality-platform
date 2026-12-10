import type { DeviceVrPresenceStatus } from '@/lib/vr-presence-status'
import {
  buildLaunchHref,
  LAUNCH_QUERY_PARAM,
} from '@/lib/patient-dashboard-auto-launch'
import { LAST_ACTIVITY_KIND, type LastActivity } from '@virtality/shared/types'

export const QUICK_START_PROGRAM_ID = 'quick-start'

export type HomePickerSelection = {
  patientId: string | null
  /** A Reusable Program id, or `QUICK_START_PROGRAM_ID`. */
  programId: string | null
  /** A game's catalog id (`game.list` id). Set instead of `programId`, never with it. */
  gameId: string | null
  deviceId: string | null
}

/** The two tabs of the "What" step. */
export type HomePickerTab = 'program' | 'game'

/** Query params the patient dashboard reads to start a game. */
export const GAME_MODE_QUERY = { mode: 'games', game: 'game' } as const

export const emptyHomePickerSelection: HomePickerSelection = {
  patientId: null,
  programId: null,
  gameId: null,
  deviceId: null,
}

/** The picker's three steps; the "What" step holds either a program or a game. */
export type HomePickerStepKey = 'patientId' | 'programId' | 'deviceId'

const missingLabels: Record<HomePickerStepKey, string> = {
  patientId: 'choose a patient',
  programId: 'choose a program or game',
  deviceId: 'choose a headset to continue',
}

export type HomePickerSummary = {
  /** Names of what is already chosen, in step order. */
  chosen: string[]
  /** Prompt for the first step still open, or null when ready to launch. */
  missing: string | null
}

export function summarizeHomePicker(
  selection: HomePickerSelection,
  names: Partial<
    Record<HomePickerStepKey | 'gameId', string | null | undefined>
  >,
): HomePickerSummary {
  const chosen: string[] = []
  let missing: string | null = null

  for (const key of ['patientId', 'programId', 'deviceId'] as const) {
    const name =
      key === 'programId' && selection.gameId
        ? names.gameId
        : selection[key]
          ? names[key]
          : null
    if (name) chosen.push(name)
    else if (!missing) missing = missingLabels[key]
  }

  return { chosen, missing }
}

export function isHomePickerReady(selection: HomePickerSelection): boolean {
  return Boolean(
    selection.patientId &&
    (selection.programId || selection.gameId) &&
    selection.deviceId,
  )
}

/** A headset can be chosen only when paired and not known to be offline. */
export function isHeadsetSelectable(status: DeviceVrPresenceStatus): boolean {
  return status === 'online' || status === 'loading'
}

/**
 * Where Launch sends the clinician: the patient dashboard, armed to connect
 * the headset and start treatment (after Quick Start, when that was picked).
 */
export function homeLaunchHref(selection: HomePickerSelection): string | null {
  if (!isHomePickerReady(selection) || !selection.patientId) return null
  if (selection.gameId) {
    // The patient dashboard loads this game on the headset once it connects.
    const params = new URLSearchParams()
    params.set(LAUNCH_QUERY_PARAM, '1')
    params.set('mode', GAME_MODE_QUERY.mode)
    params.set(GAME_MODE_QUERY.game, selection.gameId)
    return `/patients/${selection.patientId}/patient-dashboard?${params.toString()}`
  }
  return buildLaunchHref(selection.patientId, {
    launch: true,
    quickStart: selection.programId === QUICK_START_PROGRAM_ID,
  })
}

/**
 * What to preselect for a patient: their Last Activity when that program or
 * game still exists, else their Last Used Program. `gameIds` is undefined
 * while the game list loads (null result: wait, a game cannot be ruled in or
 * out yet) and empty when it could not be loaded (a game cannot be verified).
 */
export function pickFromLastActivity(
  lastActivity: LastActivity | null,
  lastProgramId: string | undefined,
  available: { programIds: string[]; gameIds?: string[] },
): Pick<HomePickerSelection, 'programId' | 'gameId'> | null {
  if (lastActivity?.kind === LAST_ACTIVITY_KIND.Game) {
    if (!available.gameIds) return null
    if (available.gameIds.includes(lastActivity.id)) {
      return { programId: null, gameId: lastActivity.id }
    }
  }
  if (
    lastActivity?.kind === LAST_ACTIVITY_KIND.Program &&
    available.programIds.includes(lastActivity.id)
  ) {
    return { programId: lastActivity.id, gameId: null }
  }
  return { programId: lastProgramId ?? null, gameId: null }
}

/** Keeps a saved program/game/headset only while it still exists in the lists. */
export function reconcileHomePickerSelection(
  selection: HomePickerSelection,
  available: {
    programIds: string[]
    /** Left out while the game list loads, so a pick is not dropped early. */
    gameIds?: string[]
    deviceIds: string[]
  },
): HomePickerSelection {
  const programId =
    selection.programId === QUICK_START_PROGRAM_ID ||
    (selection.programId && available.programIds.includes(selection.programId))
      ? selection.programId
      : null
  const gameId =
    selection.gameId &&
    (!available.gameIds || available.gameIds.includes(selection.gameId))
      ? selection.gameId
      : null
  const deviceId =
    selection.deviceId && available.deviceIds.includes(selection.deviceId)
      ? selection.deviceId
      : null
  return { ...selection, programId, gameId, deviceId }
}

/** Drops a pick whose patient or program was just deleted. */
export function clearRemovedHomePick(
  selection: HomePickerSelection,
  key: 'patientId' | 'programId' | 'gameId',
  removedId: string,
): HomePickerSelection {
  return selection[key] === removedId
    ? { ...selection, [key]: null }
    : selection
}

export function isSameHomePickerSelection(
  a: HomePickerSelection,
  b: HomePickerSelection,
): boolean {
  return (
    a.patientId === b.patientId &&
    a.programId === b.programId &&
    a.gameId === b.gameId &&
    a.deviceId === b.deviceId
  )
}
