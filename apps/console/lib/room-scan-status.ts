import type { SpaceStatusPayload } from '@virtality/shared/types'

/**
 * What the Games card says about the headset's room scan. `unknown` means no
 * answer yet: the headset is away, has not answered, or runs an older build.
 */
export type RoomScanView = 'unknown' | 'found' | 'missing'

export function roomScanView(status: SpaceStatusPayload | null): RoomScanView {
  if (!status) return 'unknown'
  // Without room access the headset cannot see a scan, so there is none to use.
  if (!status.access || status.scanned === false) return 'missing'
  return status.scanned ? 'found' : 'unknown'
}

/**
 * Load is held back only for a game that needs a room scan, and only when
 * the headset said it has none. `unknown` is a warning, not a block: the
 * headset checks the room again when it loads the game.
 */
export function isLoadBlockedByRoomScan(
  needsRoomScan: boolean,
  status: SpaceStatusPayload | null,
): boolean {
  return needsRoomScan && roomScanView(status) === 'missing'
}

/** While a game is loaded: the headset is not in a usable scanned room. */
export function isRoomNotUsable(status: SpaceStatusPayload | null): boolean {
  return status?.usable === false
}
