'use client'

import { useEffect, useRef, useState } from 'react'
import {
  GAME_EVENT,
  ROOM_EVENT,
  SPACE_EVENT,
  parseGameLoadFailedPayload,
  parseSpaceSetupStartAckPayload,
  parseSpaceStatusPayload,
  type GameRoomProblem,
  type SpaceStatusPayload,
} from '@virtality/shared/types'
import { subscribe } from '@/lib/device-event-controller'
import { clientLog } from '@/lib/client-log'
import {
  roomScanView,
  type RoomScanPending,
  type RoomScanView,
} from '@/lib/room-scan-status'
import type { VRDevice } from '@/types/models'

/** How long the headset has to answer a request to open Space Setup. */
export const SPACE_SETUP_ACK_TIMEOUT_MS = 10_000
/** How long the headset has to report its room scan once it is in the room. */
export const ROOM_STATUS_TIMEOUT_MS = 8_000
/**
 * How long a headset that left mid-scan may stay away before the console
 * stops showing it as scanning. Space Setup may pause the app and drop its
 * connection, so this is minutes, not seconds.
 */
export const ROOM_SCAN_AWAY_WAIT_MS = 5 * 60_000

/** Something went wrong with the room scan; the dashboard shows a dialog. */
export type RoomScanError =
  /** Scan room got no answer. */
  | { kind: 'noAnswer' }
  /** The headset refused to scan: it is not in the waiting room. */
  | { kind: 'busy' }
  /** Space Setup closed without saving a scan. */
  | { kind: 'noScanSaved' }
  /** The headset never reported its room scan. */
  | { kind: 'noStatus' }
  /** The headset refused to load the game for the room. */
  | { kind: 'loadRefused'; problem: GameRoomProblem | null }

export type RoomScan = {
  /** The headset's last answer; `null` until it answers. */
  status: SpaceStatusPayload | null
  view: RoomScanView
  /** Space Setup is open in the headset. */
  scanning: boolean
  /** Asked the headset to open Space Setup; no answer yet. */
  starting: boolean
  startScan: () => void
  /** Asks the headset for its room scan again, after it did not answer. */
  checkAgain: () => void
  error: RoomScanError | null
  dismissError: () => void
}

export type RoomScanOptions = {
  /** The headset is in the room. */
  headsetPresent: boolean
  /**
   * A game that needs a scan is chosen: only then does a headset that never
   * reports its room scan count as an error.
   */
  watching: boolean
}

/**
 * The headset's room scan, which games that need floor space depend on. The
 * console asks for it whenever the headset joins the room, and the headset
 * also sends it unasked when Space Setup closes or room access changes. Only
 * the physio starts a scan, from here, and only while the headset is in the
 * waiting room (no game loaded); the headset refuses it otherwise. What goes
 * wrong becomes `error`, for the dashboard's dialog.
 */
export function useRoomScan(
  device: VRDevice | null | undefined,
  { headsetPresent, watching }: RoomScanOptions,
): RoomScan {
  const [status, setStatus] = useState<SpaceStatusPayload | null>(null)
  const [scanning, setScanningState] = useState(false)
  const [starting, setStarting] = useState(false)
  const [timedOut, setTimedOut] = useState(false)
  const [error, setError] = useState<RoomScanError | null>(null)
  const scanningRef = useRef(false)
  const ackTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const awayTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const deviceRef = useRef(device)
  useEffect(() => {
    deviceRef.current = device
  }, [device])

  const setScanning = (next: boolean) => {
    scanningRef.current = next
    setScanningState(next)
  }

  const clearTimer = (ref: typeof ackTimeoutRef) => {
    if (ref.current) clearTimeout(ref.current)
    ref.current = null
  }

  const request = () => deviceRef.current?.events.space.StatusRequest()

  const socket = device?.socket
  useEffect(() => {
    if (!socket) return
    setStatus(null)
    setScanning(false)
    setStarting(false)
    setTimedOut(false)

    const unsubscribeSpace = subscribe(socket, SPACE_EVENT, {
      // Also the sign that Space Setup closed, whether or not it scanned.
      Status: (raw: unknown) => {
        const next = parseSpaceStatusPayload(raw)
        if (!next) {
          // The card would stay on its old answer with no trace: record what
          // the headset sent.
          clientLog.warn('console.room_scan.status.unparsed', {
            payload: typeof raw === 'string' ? raw : JSON.stringify(raw),
          })
          return
        }
        clearTimer(awayTimeoutRef)
        if (scanningRef.current && roomScanView(next) !== 'found') {
          setError({ kind: 'noScanSaved' })
        }
        setStatus(next)
        setTimedOut(false)
        setScanning(false)
      },
      SetupStartAck: (raw: unknown) => {
        const ack = parseSpaceSetupStartAckPayload(raw)
        if (!ack) return
        clearTimer(ackTimeoutRef)
        setStarting(false)
        if (ack.started) {
          setScanning(true)
          return
        }
        setError({ kind: 'busy' })
      },
    })

    const unsubscribeRoom = subscribe(socket, ROOM_EVENT, {
      RoomComplete: () => {
        clearTimer(awayTimeoutRef)
        request()
      },
      MemberLeft: () => {
        clearTimer(ackTimeoutRef)
        setStarting(false)
        if (!scanningRef.current) {
          setStatus(null)
          return
        }
        // Space Setup may have dropped the headset's connection: keep
        // "scanning" for a while instead of forgetting it.
        clearTimer(awayTimeoutRef)
        awayTimeoutRef.current = setTimeout(() => {
          setScanning(false)
          setStatus(null)
        }, ROOM_SCAN_AWAY_WAIT_MS)
      },
    })

    // A load refused for the room: say why, and ask again, since what the
    // card shows may be stale (say a scan "found" while access was turned
    // off since).
    const unsubscribeGame = subscribe(socket, GAME_EVENT, {
      LoadFailed: (raw: unknown) => {
        const payload = parseGameLoadFailedPayload(raw)
        if (payload?.reason !== 'roomNotUsable') return
        setError({ kind: 'loadRefused', problem: payload.problem ?? null })
        request()
      },
    })

    // The console's own connection dropped: what the headset said may no
    // longer hold. Reconnecting rejoins the room, which asks again.
    const forget = () => setStatus(null)
    socket.on('disconnect', forget)

    // The connection outlives the page, so the room may already be complete.
    if (socket.connected) request()

    return () => {
      unsubscribeSpace()
      unsubscribeRoom()
      unsubscribeGame()
      socket.off('disconnect', forget)
      clearTimer(ackTimeoutRef)
      clearTimer(awayTimeoutRef)
    }
  }, [socket])

  // A headset in the room has a few seconds to report its room scan.
  const awaiting =
    watching && headsetPresent && status == null && !scanning && !timedOut
  useEffect(() => {
    if (!awaiting) return
    deviceRef.current?.events.space.StatusRequest()
    const timer = setTimeout(() => {
      setTimedOut(true)
      setError({ kind: 'noStatus' })
    }, ROOM_STATUS_TIMEOUT_MS)
    return () => clearTimeout(timer)
  }, [awaiting])

  const startScan = () => {
    const target = deviceRef.current
    if (!target || starting || scanningRef.current) return
    setStarting(true)
    target.events.space.SetupStart()
    clearTimer(ackTimeoutRef)
    ackTimeoutRef.current = setTimeout(() => {
      setStarting(false)
      setError({ kind: 'noAnswer' })
    }, SPACE_SETUP_ACK_TIMEOUT_MS)
  }

  const pending: RoomScanPending = !headsetPresent
    ? 'noHeadset'
    : timedOut
      ? 'noStatus'
      : 'checking'

  return {
    status,
    view: roomScanView(status, pending),
    scanning,
    starting,
    startScan,
    checkAgain: () => {
      setError(null)
      setTimedOut(false)
    },
    error,
    dismissError: () => setError(null),
  }
}
