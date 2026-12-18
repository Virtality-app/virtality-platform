'use client'

import { useCallback, useEffect, useRef } from 'react'
import type { VRDevice } from '@/types/models'
import { useCastingHandshake } from '@/hooks/use-casting-handshake'
import { trackAnalyticsEvent } from '@/lib/analytics-contract'

/**
 * The casting panel's stream: it starts as soon as the panel is open and the
 * headset is connected, and stops when the panel closes. Retry stops it and
 * asks the headset again, for a stream that is slow to appear.
 */
export function useCastingSession(
  device: VRDevice | null | undefined,
  connected: boolean,
) {
  const { startCasting, restartCasting, videoRef, status } =
    useCastingHandshake(device?.socket ?? null)
  const deviceId = device?.data.id
  /** When the current cast was requested, or null when none is. */
  const startedAtRef = useRef<number | null>(null)

  const trackStarted = useCallback(() => {
    startedAtRef.current = Date.now()
    trackAnalyticsEvent('casting_started', {
      enabled: true,
      device_id: deviceId,
    })
  }, [deviceId])

  const trackStopped = useCallback(() => {
    if (startedAtRef.current === null) return
    trackAnalyticsEvent('casting_stopped', {
      enabled: false,
      duration_sec: (Date.now() - startedAtRef.current) / 1000,
      device_id: deviceId,
    })
    startedAtRef.current = null
  }, [deviceId])

  useEffect(() => {
    if (!connected || !deviceId || status !== 'idle') return
    if (startedAtRef.current !== null) return
    trackStarted()
    void startCasting()
  }, [connected, deviceId, startCasting, status, trackStarted])

  // Closing the panel stops the stream (`useCastingHandshake` tells the
  // headset); record it here.
  useEffect(() => trackStopped, [trackStopped])

  const retry = useCallback(() => {
    trackStopped()
    trackStarted()
    void restartCasting()
  }, [restartCasting, trackStarted, trackStopped])

  return { status, videoRef, retry }
}
