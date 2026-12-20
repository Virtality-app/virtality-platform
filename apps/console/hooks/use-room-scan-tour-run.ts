'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useGameGuide } from '@virtality/react-query'
import type { RoomScan } from '@/hooks/use-room-scan'
import { trackAnalyticsEvent } from '@/lib/analytics-contract'
import {
  advanceRoomScanTour,
  ROOM_SCAN_GUIDE_KEY,
  ROOM_SCAN_TOUR_STEPS,
  roomScanTourStart,
  skipRoomScanTourVideo,
  type RoomScanSnapshot,
  type RoomScanTourRun,
} from '@/lib/room-scan-tour'

const STEP_COUNT = ROOM_SCAN_TOUR_STEPS.length

export type RoomScanTourInput = {
  roomScan: RoomScan
  /** Games mode, with a game chosen that needs a room scan. */
  needed: boolean
  /** A game is loading, loaded or unloading. */
  gameActive: boolean
}

export type RoomScanTourControls = {
  run: RoomScanTourRun | null
  /** The Game Guide video for the scan, when staff added one. */
  videoUrl: string | null
  /** Show me how. */
  start: () => void
  skip: () => void
  /** Next on the video step. */
  nextFromVideo: () => void
  /** Done on the last step. */
  finish: () => void
}

/**
 * Runs the room scan tour. It starts by itself when the chosen game needs a
 * scan and the headset reports none, unless the physio skipped it earlier in
 * this dashboard visit; Show me how starts it any time. It follows the
 * headset from step to step, and ends when the game loads or is no longer
 * one that needs a scan.
 */
export function useRoomScanTourRun({
  roomScan,
  needed,
  gameActive,
}: RoomScanTourInput): RoomScanTourControls {
  const guide = useGameGuide(ROOM_SCAN_GUIDE_KEY, { enabled: needed })
  const videoUrl = guide.data?.cdnUrl ?? null
  const hasVideo = videoUrl != null

  const [run, setRun] = useState<RoomScanTourRun | null>(null)
  const [skipped, setSkipped] = useState(false)
  const { view, starting, scanning } = roomScan
  const snapshot: RoomScanSnapshot = { view, starting, scanning }
  const prevRef = useRef(snapshot)

  const begin = useCallback(
    (trigger: RoomScanSnapshot) => {
      const next = roomScanTourStart(trigger, hasVideo)
      setRun(next)
      trackAnalyticsEvent('guided_tour_started', {
        tour_id: 'roomScan',
        start_step: ROOM_SCAN_TOUR_STEPS.indexOf(next.step),
      })
    },
    [hasVideo],
  )

  const stop = useCallback(
    (current: RoomScanTourRun, reason: 'closed' | 'left_page') => {
      trackAnalyticsEvent('guided_tour_dismissed', {
        tour_id: 'roomScan',
        step: ROOM_SCAN_TOUR_STEPS.indexOf(current.step),
        step_count: STEP_COUNT,
        reason,
      })
      setRun(null)
    },
    [],
  )

  const complete = useCallback(() => {
    trackAnalyticsEvent('guided_tour_completed', {
      tour_id: 'roomScan',
      step_count: STEP_COUNT,
    })
    setRun(null)
  }, [])

  // Follow the headset: a scan under way, a scan in, or one that stopped.
  useEffect(() => {
    const prev = prevRef.current
    const next = { view, starting, scanning }
    prevRef.current = next
    setRun((current) =>
      current ? advanceRoomScanTour(current, prev, next, hasVideo) : current,
    )
  }, [view, starting, scanning, hasVideo])

  // Start by itself when the headset says there is no scan.
  const shouldAutoStart =
    needed &&
    !gameActive &&
    !skipped &&
    run == null &&
    view === 'missing' &&
    !starting &&
    !scanning
  useEffect(() => {
    if (shouldAutoStart) begin({ view: 'missing', starting, scanning })
  }, [shouldAutoStart, begin, starting, scanning])

  // Loading the game on the last step finishes the tour; loading it earlier,
  // or leaving Games mode or the game, ends it.
  useEffect(() => {
    if (!run) return
    if (gameActive && run.step === 'ready') complete()
    else if (gameActive || !needed) stop(run, 'left_page')
  }, [run, gameActive, needed, complete, stop])

  return {
    run,
    videoUrl,
    start: () => {
      if (!run) begin({ view, starting, scanning })
    },
    skip: () => {
      if (!run) return
      setSkipped(true)
      stop(run, 'closed')
    },
    nextFromVideo: () =>
      setRun((current) => (current ? skipRoomScanTourVideo(current) : current)),
    finish: complete,
  }
}
