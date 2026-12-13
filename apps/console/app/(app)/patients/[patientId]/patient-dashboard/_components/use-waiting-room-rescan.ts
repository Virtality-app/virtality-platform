'use client'

import { useEffect, useRef, useState } from 'react'
import type { RoomScan } from '@/hooks/use-room-scan'
import type { GameSessionStatus } from '@/lib/game-session-state'

/**
 * Scans happen only in the waiting room. In it, Scan room / Rescan opens
 * Space Setup at once. With a game loaded it first asks to go back: confirming
 * unloads the game (which ends the Game Session) and starts the scan once the
 * headset has confirmed the unload. If the headset is gone by then, no scan
 * starts.
 */
export function useWaitingRoomRescan({
  status,
  unload,
  roomScan,
}: {
  status: GameSessionStatus
  unload: () => void
  roomScan: Pick<RoomScan, 'view' | 'startScan'>
}) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const scanAfterUnloadRef = useRef(false)

  useEffect(() => {
    if (!scanAfterUnloadRef.current || status !== 'idle') return
    scanAfterUnloadRef.current = false
    // An unknown status means the headset left: there is nothing to scan with.
    if (roomScan.view !== 'unknown') roomScan.startScan()
  }, [status, roomScan])

  const requestScan = () => {
    if (status === 'idle') {
      roomScan.startScan()
      return
    }
    setConfirmOpen(true)
  }

  const confirm = () => {
    setConfirmOpen(false)
    scanAfterUnloadRef.current = true
    unload()
  }

  return {
    requestScan,
    confirmOpen,
    confirm,
    cancel: () => setConfirmOpen(false),
  }
}
