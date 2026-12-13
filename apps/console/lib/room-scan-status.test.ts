import { describe, expect, it } from 'vitest'
import {
  isLoadBlockedByRoomScan,
  isRoomNotUsable,
  roomScanView,
} from './room-scan-status'

const status = (
  access: boolean,
  scanned: boolean | null,
  usable: boolean | null = null,
) => ({ access, scanned, usable })

describe('roomScanView', () => {
  it.each([
    ['no answer', null, 'unknown'],
    ['a scan', status(true, true), 'found'],
    ['no scan', status(true, false), 'missing'],
    ['no room access', status(false, null), 'missing'],
    ['access but no scan answer', status(true, null), 'unknown'],
  ] as const)('%s reads as %s', (_, value, view) => {
    expect(roomScanView(value)).toBe(view)
  })
})

describe('isLoadBlockedByRoomScan', () => {
  it('blocks a game that needs a scan when the headset has none', () => {
    expect(isLoadBlockedByRoomScan(true, status(true, false))).toBe(true)
    expect(isLoadBlockedByRoomScan(true, status(false, null))).toBe(true)
  })

  it('does not block when the status is unknown', () => {
    expect(isLoadBlockedByRoomScan(true, null)).toBe(false)
  })

  it('never blocks a game that does not need a scan', () => {
    expect(isLoadBlockedByRoomScan(false, status(true, false))).toBe(false)
  })
})

describe('isRoomNotUsable', () => {
  it('is true only when the headset says the room is not usable', () => {
    expect(isRoomNotUsable(status(true, true, false))).toBe(true)
    expect(isRoomNotUsable(status(true, true, true))).toBe(false)
    expect(isRoomNotUsable(status(true, true, null))).toBe(false)
    expect(isRoomNotUsable(null)).toBe(false)
  })
})
