import type { SpaceStatusPayload } from '@virtality/shared/types'

/**
 * What the Games card says about the headset's room scan:
 * - `found` / `missing`: what the headset reported. Room access off counts
 *   as missing, since the headset cannot use its scan without it.
 * - `noHeadset`: no headset in the room, so nothing to ask.
 * - `checking`: asked the headset and waiting for its answer.
 * - `noStatus`: the headset did not answer in time, or answered without
 *   saying whether it has a scan.
 */
export type RoomScanView =
  | 'found'
  | 'missing'
  | 'noHeadset'
  | 'checking'
  | 'noStatus'

/** While the headset has not answered: why. */
export type RoomScanPending = 'noHeadset' | 'checking' | 'noStatus'

export function roomScanView(
  status: SpaceStatusPayload | null,
  pending: RoomScanPending = 'checking',
): RoomScanView {
  if (!status) return pending
  if (!status.access || status.scanned === false) return 'missing'
  return status.scanned ? 'found' : 'noStatus'
}

/**
 * Load waits, for a game that needs a room scan, while the headset has none
 * or the console is still asking. A headset that never answered does not
 * block: it checks the room again when it loads the game.
 */
export function isLoadBlockedByRoomScan(
  needsRoomScan: boolean,
  view: RoomScanView,
): boolean {
  return needsRoomScan && (view === 'missing' || view === 'checking')
}

/** While a game is loaded: the headset is not in a usable scanned room. */
export function isRoomNotUsable(status: SpaceStatusPayload | null): boolean {
  return status?.usable === false
}
