import type { RoomScanView } from '@/lib/room-scan-status'

/**
 * The room scan tour: walks the physio through scanning the room for a game
 * that needs one. Unlike the Getting started tours it starts from code, on
 * the patient dashboard, and follows the headset rather than clicks:
 *
 * 1. `press`: Scan room in the toolbar.
 * 2. `video`: the Game Guide video on how to scan, when there is one.
 * 3. `headset`: put the headset on and scan; waits for the headset.
 * 4. `ready`: the scan is in, Load game is ready.
 */
export type RoomScanTourStep = 'press' | 'video' | 'headset' | 'ready'

/** The Guide ID of the video the `video` step plays. */
export const ROOM_SCAN_GUIDE_KEY = 'roomScan'

/** `data-tour` values the tour highlights, and its copy keys. */
export const ROOM_SCAN_TOUR_TARGETS: Record<RoomScanTourStep, string> = {
  press: 'room-scan-start',
  video: 'room-scan-video',
  headset: 'room-scan-status',
  ready: 'game-load',
}

/** What the tour follows from the headset. */
export type RoomScanSnapshot = {
  view: RoomScanView
  /** Asked the headset to open Space Setup; no answer yet. */
  starting: boolean
  /** Space Setup is open in the headset. */
  scanning: boolean
}

/**
 * Why the tour went back to `press`: Space Setup closed without a scan, or
 * the headset never opened it (refused or did not answer).
 */
export type RoomScanTourRetry = 'noScan' | 'notStarted'

export type RoomScanTourRun = {
  step: RoomScanTourStep
  retry: RoomScanTourRetry | null
}

const afterPress = (hasVideo: boolean): RoomScanTourStep =>
  hasVideo ? 'video' : 'headset'

/** Where a tour started now begins: further on when a scan is under way. */
export function roomScanTourStart(
  scan: RoomScanSnapshot,
  hasVideo: boolean,
): RoomScanTourRun {
  return {
    step: scan.starting || scan.scanning ? afterPress(hasVideo) : 'press',
    retry: null,
  }
}

/**
 * The tour's next state when the headset's room scan changes from `prev` to
 * `next`. Steps 1 to 3 jump to `ready` as soon as a scan is in; a scan that
 * stops without one sends the tour back to `press`.
 */
export function advanceRoomScanTour(
  run: RoomScanTourRun,
  prev: RoomScanSnapshot,
  next: RoomScanSnapshot,
  hasVideo: boolean,
): RoomScanTourRun {
  if (run.step === 'ready') return run

  const busy = next.starting || next.scanning
  if (!busy && next.view === 'found') return { step: 'ready', retry: null }

  if (run.step === 'press') {
    return busy ? { step: afterPress(hasVideo), retry: null } : run
  }

  const wasBusy = prev.starting || prev.scanning
  if (wasBusy && !busy) {
    return {
      step: 'press',
      retry: prev.scanning ? 'noScan' : 'notStarted',
    }
  }
  return run
}

/** Next on the video step. */
export function skipRoomScanTourVideo(run: RoomScanTourRun): RoomScanTourRun {
  return run.step === 'video' ? { ...run, step: 'headset' } : run
}

/** The step's position, for analytics. */
export const ROOM_SCAN_TOUR_STEPS: RoomScanTourStep[] = [
  'press',
  'video',
  'headset',
  'ready',
]
