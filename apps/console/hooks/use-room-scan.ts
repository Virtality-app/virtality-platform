'use client'

import { useEffect, useRef, useState } from 'react'
import {
  GAME_EVENT,
  ROOM_EVENT,
  SPACE_EVENT,
  parseGameLoadFailedPayload,
  parseSpaceSetupStartAckPayload,
  parseSpaceStatusPayload,
  type SpaceStatusPayload,
} from '@virtality/shared/types'
import { subscribe } from '@/lib/device-event-controller'
import { notify } from '@/lib/notify'
import { clientLog } from '@/lib/client-log'
import { roomScanView, type RoomScanView } from '@/lib/room-scan-status'
import type { VRDevice } from '@/types/models'

/** How long the headset has to answer a request to open Space Setup. */
export const SPACE_SETUP_ACK_TIMEOUT_MS = 10_000
/**
 * How long a headset that left mid-scan may stay away before the console
 * stops showing it as scanning. Space Setup may pause the app and drop its
 * connection, so this is minutes, not seconds.
 */
export const ROOM_SCAN_AWAY_WAIT_MS = 5 * 60_000

export type RoomScan = {
  /** The headset's last answer; `null` until it answers. */
  status: SpaceStatusPayload | null
  view: RoomScanView
  /** Space Setup is open in the headset. */
  scanning: boolean
  /** Asked the headset to open Space Setup; no answer yet. */
  starting: boolean
  startScan: () => void
}

/**
 * The headset's room scan, which games that need floor space depend on. The
 * console asks for it whenever the headset joins the room, and the headset
 * also sends it unasked when Space Setup closes or room access changes. Only
 * the physio starts a scan, from here, and only while the headset is in the
 * waiting room (no game loaded); the headset refuses it otherwise.
 */
export function useRoomScan(device: VRDevice | null | undefined): RoomScan {
  const [status, setStatus] = useState<SpaceStatusPayload | null>(null)
  const [scanning, setScanningState] = useState(false)
  const [starting, setStarting] = useState(false)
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

  const socket = device?.socket
  useEffect(() => {
    if (!socket) return
    setStatus(null)
    setScanning(false)
    setStarting(false)

    const request = () => deviceRef.current?.events.space.StatusRequest()

    const unsubscribeSpace = subscribe(socket, SPACE_EVENT, {
      // Also the sign that Space Setup closed, whether or not it scanned.
      Status: (raw: unknown) => {
        const next = parseSpaceStatusPayload(raw)
        if (!next) {
          // The card would stay on its old answer (or "unknown") with no
          // trace: record what the headset sent.
          clientLog.warn('console.room_scan.status.unparsed', {
            payload: typeof raw === 'string' ? raw : JSON.stringify(raw),
          })
          return
        }
        clearTimer(awayTimeoutRef)
        setStatus(next)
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
        notify.error({ key: 'game.scan.busy', ns: 'patient-dashboard' })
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

    // A load refused for the room means what this card shows may be stale,
    // say a scan "found" while access was turned off since. Ask again, so the
    // button matches what the refusal message tells the physio to press.
    const unsubscribeGame = subscribe(socket, GAME_EVENT, {
      LoadFailed: (raw: unknown) => {
        if (parseGameLoadFailedPayload(raw)?.reason === 'roomNotUsable') {
          request()
        }
      },
    })

    // The connection outlives the page, so the room may already be complete.
    if (socket.connected) request()

    return () => {
      unsubscribeSpace()
      unsubscribeRoom()
      unsubscribeGame()
      clearTimer(ackTimeoutRef)
      clearTimer(awayTimeoutRef)
    }
  }, [socket])

  const startScan = () => {
    const target = deviceRef.current
    if (!target || starting || scanningRef.current) return
    setStarting(true)
    target.events.space.SetupStart()
    clearTimer(ackTimeoutRef)
    ackTimeoutRef.current = setTimeout(() => {
      setStarting(false)
      notify.error({ key: 'game.scan.noAnswer', ns: 'patient-dashboard' })
    }, SPACE_SETUP_ACK_TIMEOUT_MS)
  }

  return {
    status,
    view: roomScanView(status),
    scanning,
    starting,
    startScan,
  }
}
