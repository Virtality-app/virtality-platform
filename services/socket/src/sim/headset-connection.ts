import { io } from 'socket.io-client'
import {
  CONNECTION_EVENT,
  PROGRAM_EVENT,
  ROOM_PEER_ROLE,
} from '@virtality/shared/types'
import {
  createSimulatedHeadset,
  type Emit,
  type SimulatedHeadsetOptions,
} from './simulated-headset'

const TICK_MS = 100

export type HeadsetConnectionOptions = {
  socketUrl: string
  roomCode: string
  headset: SimulatedHeadsetOptions
  /** Lose the connection once per program, `afterMs` after it starts, for `forMs`. */
  drop?: { afterMs: number; forMs: number }
}

/** Joins `roomCode` as the `vr` peer and answers events with a Simulated Headset. */
export function connectSimulatedHeadset({
  socketUrl,
  roomCode,
  headset: headsetOptions,
  drop,
}: HeadsetConnectionOptions) {
  const tag = `[sim ${roomCode}]`
  const socket = io(socketUrl, {
    query: { roomCode, role: ROOM_PEER_ROLE.Vr },
  })
  const headset = createSimulatedHeadset(headsetOptions)

  function send(emits: Emit[]) {
    for (const { event, payload } of emits) {
      console.log(`${tag} → ${event}`, payload ?? '')
      if (payload === undefined) socket.emit(event)
      else socket.emit(event, payload)
    }
  }

  socket.on('connect', () => {
    console.log(
      `${tag} connected as ${socket.id} to ${socketUrl}, room ${roomCode}`,
    )
  })
  socket.on(CONNECTION_EVENT.DISCONNECTION, (reason) => {
    headset.disconnected()
    console.log(`${tag} disconnected: ${reason}`)
  })
  socket.on(CONNECTION_EVENT.ERROR, (error) => {
    console.error(`${tag} server rejected the connection:`, error)
  })

  const dropTimers = new Set<NodeJS.Timeout>()
  function later(run: () => void, ms: number) {
    const timer = setTimeout(() => {
      dropTimers.delete(timer)
      run()
    }, ms)
    dropTimers.add(timer)
  }

  function scheduleDrop({
    afterMs,
    forMs,
  }: {
    afterMs: number
    forMs: number
  }) {
    later(() => {
      socket.disconnect()
      later(() => socket.connect(), forMs)
    }, afterMs)
  }

  socket.onAny((event: string, payload?: unknown) => {
    console.log(`${tag} ← ${event}`, payload ?? '')
    send(headset.handle(event, payload))
    if (drop && event === PROGRAM_EVENT.Start) scheduleDrop(drop)
  })

  const ticker = setInterval(() => send(headset.tick(Date.now())), TICK_MS)

  return {
    close() {
      clearInterval(ticker)
      for (const timer of dropTimers) clearTimeout(timer)
      socket.close()
    },
  }
}
