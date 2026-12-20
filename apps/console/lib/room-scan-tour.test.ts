import { describe, expect, it } from 'vitest'
import {
  advanceRoomScanTour,
  roomScanTourStart,
  skipRoomScanTourVideo,
  type RoomScanSnapshot,
  type RoomScanTourRun,
} from './room-scan-tour'

const missing: RoomScanSnapshot = {
  view: 'missing',
  starting: false,
  scanning: false,
}
const starting: RoomScanSnapshot = { ...missing, starting: true }
const scanning: RoomScanSnapshot = { ...missing, scanning: true }
const found: RoomScanSnapshot = { ...missing, view: 'found' }

const at = (step: RoomScanTourRun['step']): RoomScanTourRun => ({
  step,
  retry: null,
})

describe('roomScanTourStart', () => {
  it('starts at Scan room when nothing is under way', () => {
    expect(roomScanTourStart(missing, true)).toEqual(at('press'))
  })

  it('starts at the video, or the headset without one, during a scan', () => {
    expect(roomScanTourStart(scanning, true)).toEqual(at('video'))
    expect(roomScanTourStart(scanning, false)).toEqual(at('headset'))
  })
})

describe('advanceRoomScanTour', () => {
  it('moves on from Scan room once the headset is asked to scan', () => {
    expect(advanceRoomScanTour(at('press'), missing, starting, true)).toEqual(
      at('video'),
    )
    expect(advanceRoomScanTour(at('press'), missing, starting, false)).toEqual(
      at('headset'),
    )
  })

  it('stays on the video while the headset scans', () => {
    expect(advanceRoomScanTour(at('video'), starting, scanning, true)).toEqual(
      at('video'),
    )
  })

  it('jumps to ready when the scan arrives, from any step', () => {
    for (const step of ['press', 'video', 'headset'] as const) {
      expect(advanceRoomScanTour(at(step), scanning, found, true)).toEqual(
        at('ready'),
      )
    }
  })

  it('goes back to Scan room when Space Setup closes without a scan', () => {
    expect(advanceRoomScanTour(at('headset'), scanning, missing, true)).toEqual(
      { step: 'press', retry: 'noScan' },
    )
  })

  it('goes back to Scan room when the headset never opens Space Setup', () => {
    expect(advanceRoomScanTour(at('video'), starting, missing, true)).toEqual({
      step: 'press',
      retry: 'notStarted',
    })
  })

  it('clears the retry note once the physio presses Scan room again', () => {
    expect(
      advanceRoomScanTour(
        { step: 'press', retry: 'noScan' },
        missing,
        starting,
        true,
      ),
    ).toEqual(at('video'))
  })

  it('stays ready', () => {
    expect(advanceRoomScanTour(at('ready'), found, missing, true)).toEqual(
      at('ready'),
    )
  })
})

describe('skipRoomScanTourVideo', () => {
  it('moves from the video to the headset step', () => {
    expect(skipRoomScanTourVideo(at('video'))).toEqual(at('headset'))
    expect(skipRoomScanTourVideo(at('press'))).toEqual(at('press'))
  })
})
