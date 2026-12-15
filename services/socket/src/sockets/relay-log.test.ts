import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import {
  CASTING_EVENT,
  ROOM_EVENT,
  ROOM_PEER_ROLE,
} from '@virtality/shared/types'
import { createRoleSlotRoomRegistry } from '../domain/role-slot-room-registry'
import { createServerDeviceController } from './server-device-controller'
import { createSocketTestHarness, waitForEvent } from './socket-test-helpers'

describe('socket.relay.emit log', () => {
  const registry = createRoleSlotRoomRegistry()
  const controller = createServerDeviceController({ registry })
  const harness = createSocketTestHarness(controller.connectionHandler)
  beforeAll(() => harness.start())
  afterAll(async () => {
    vi.restoreAllMocks()
    await harness.stop()
  })

  it('relays TURN credentials unchanged and logs only the payload size', async () => {
    const lines: string[] = []
    vi.spyOn(console, 'log').mockImplementation((line: string) => {
      lines.push(line)
    })
    const roomCode = 'relay-log'
    const consoleSocket = harness.connectClient({
      roomCode,
      role: ROOM_PEER_ROLE.Console,
    })
    const consoleJoined = waitForEvent(consoleSocket, ROOM_EVENT.RoomJoined)
    const vrSocket = harness.connectClient({
      roomCode,
      role: ROOM_PEER_ROLE.Vr,
    })
    await Promise.all([
      consoleJoined,
      waitForEvent(vrSocket, ROOM_EVENT.RoomJoined),
    ])

    const payload = JSON.stringify([{ urls: ['turn:x'], credential: 's3cret' }])
    const received = waitForEvent(vrSocket, CASTING_EVENT.RequestOffer)
    consoleSocket.emit(CASTING_EVENT.RequestOffer, payload)
    await expect(received).resolves.toEqual(payload)

    expect(lines.join('\n')).not.toContain('turn:x')
    expect(lines.join('\n')).not.toContain('s3cret')
    const relayed = lines.find((line) => line.includes('socket.relay.emit'))
    expect(JSON.parse(relayed!)).toMatchObject({
      eventName: CASTING_EVENT.RequestOffer,
      roomCode,
      payloadType: 'string',
      payloadSize: payload.length,
    })
  })
})
