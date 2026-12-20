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
    ['a scan', status(true, true), 'found'],
    ['no scan', status(true, false), 'missing'],
    ['no room access', status(false, null), 'missing'],
    ['access but no scan answer', status(true, null), 'noStatus'],
  ] as const)('%s reads as %s', (_, value, view) => {
    expect(roomScanView(value)).toBe(view)
  })

  it('says why there is no answer yet', () => {
    expect(roomScanView(null)).toBe('checking')
    expect(roomScanView(null, 'noHeadset')).toBe('noHeadset')
    expect(roomScanView(null, 'noStatus')).toBe('noStatus')
  })
})

describe('isLoadBlockedByRoomScan', () => {
  it('blocks a game that needs a scan while there is none or it is checking', () => {
    expect(isLoadBlockedByRoomScan(true, 'missing')).toBe(true)
    expect(isLoadBlockedByRoomScan(true, 'checking')).toBe(true)
  })

  it('does not block when the headset never answered', () => {
    expect(isLoadBlockedByRoomScan(true, 'noStatus')).toBe(false)
    expect(isLoadBlockedByRoomScan(true, 'found')).toBe(false)
  })

  it('never blocks a game that does not need a scan', () => {
    expect(isLoadBlockedByRoomScan(false, 'missing')).toBe(false)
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
