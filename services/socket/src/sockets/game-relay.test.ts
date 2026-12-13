import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest'
import {
  ROOM_EVENT,
  ROOM_PEER_ROLE,
  GAME_EVENT,
  GAME_RELAY,
  SPACE_RELAY,
} from '@virtality/shared/types'
import { createRoleSlotRoomRegistry } from '../domain/role-slot-room-registry'
import { createServerDeviceController } from './server-device-controller'
import {
  createSocketTestHarness,
  expectNoEvent,
  waitForConnect,
  waitForEvent,
} from './socket-test-helpers'

// The headset sends an object payload as the JSON text it serialised (ADR 0003).
const samplePayload = JSON.stringify({ runNumber: 1 })

// Games and the room scan they depend on.
const relayEntries = [
  ...Object.entries(GAME_RELAY),
  ...Object.entries(SPACE_RELAY),
]
const payloadRelayEntries = relayEntries.filter(([, entry]) => entry.payload)
const noPayloadRelayEntries = relayEntries.filter(([, entry]) => !entry.payload)

describe('game relay', () => {
  const registry = createRoleSlotRoomRegistry()
  const controller = createServerDeviceController({ registry })
  const harness = createSocketTestHarness(controller.connectionHandler)

  beforeAll(() => harness.start())
  afterAll(() => harness.stop())

  beforeEach(() => {
    registry.reset()
  })

  afterEach(() => harness.disconnectClients())

  const connectClient = harness.connectClient.bind(harness)

  async function connectPairedRoom(roomCode: string) {
    const consoleSocket = connectClient({
      roomCode,
      role: ROOM_PEER_ROLE.Console,
    })
    const vrSocket = connectClient({
      roomCode,
      role: ROOM_PEER_ROLE.Vr,
    })

    await Promise.all([
      waitForConnect(consoleSocket),
      waitForEvent(consoleSocket, ROOM_EVENT.RoomJoined),
      waitForConnect(vrSocket),
      waitForEvent(vrSocket, ROOM_EVENT.RoomJoined),
      waitForEvent(consoleSocket, ROOM_EVENT.RoomComplete),
    ])

    return { consoleSocket, vrSocket }
  }

  it.each(payloadRelayEntries)(
    'relays %s with the same payload from console to VR and back',
    async (_key, entry) => {
      const { consoleSocket, vrSocket } = await connectPairedRoom(
        `game-payload-${entry.name}`,
      )

      const vrReceived = waitForEvent<typeof samplePayload>(
        vrSocket,
        entry.name,
      )
      consoleSocket.emit(entry.name, samplePayload)
      await expect(vrReceived).resolves.toEqual(samplePayload)

      const consoleReceived = waitForEvent<typeof samplePayload>(
        consoleSocket,
        entry.name,
      )
      vrSocket.emit(entry.name, samplePayload)
      await expect(consoleReceived).resolves.toEqual(samplePayload)
    },
  )

  it.each(noPayloadRelayEntries)(
    'relays %s with no payload from console to VR and back',
    async (_key, entry) => {
      const { consoleSocket, vrSocket } = await connectPairedRoom(
        `game-no-payload-${entry.name}`,
      )

      const vrReceived = waitForEvent<unknown>(vrSocket, entry.name)
      consoleSocket.emit(entry.name)
      await expect(vrReceived).resolves.toBeNull()

      const consoleReceived = waitForEvent<unknown>(consoleSocket, entry.name)
      vrSocket.emit(entry.name)
      await expect(consoleReceived).resolves.toBeNull()
    },
  )

  it('carries the Game Run payloads up to the console', () => {
    expect(GAME_RELAY.RoundStart).toEqual({
      name: GAME_EVENT.RoundStart,
      payload: true,
    })
    expect(GAME_RELAY.RoundEnd).toEqual({
      name: GAME_EVENT.RoundEnd,
      payload: true,
    })
  })

  it('does not deliver onRoundEnd to a socket in a different room', async () => {
    const { vrSocket } = await connectPairedRoom('game-same-room')
    const { consoleSocket: otherRoomConsole } =
      await connectPairedRoom('game-other-room')

    const leaked = expectNoEvent(otherRoomConsole, GAME_EVENT.RoundEnd)

    vrSocket.emit(GAME_EVENT.RoundEnd, samplePayload)
    await leaked
  })
})
