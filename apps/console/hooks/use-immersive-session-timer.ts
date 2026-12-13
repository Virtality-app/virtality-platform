'use client'

import { useEffect, useState } from 'react'

/**
 * Seconds since `active` last turned on, ticking once a second; `null` while
 * inactive. Turning `active` off resets the clock for the next session.
 * `since` (epoch ms) counts from an earlier start instead, for a session a
 * reloaded page picked back up.
 */
export function useImmersiveSessionTimer(
  active: boolean,
  since: number | null = null,
): number | null {
  const [elapsedSec, setElapsedSec] = useState<number | null>(null)

  useEffect(() => {
    if (!active) return
    const startedAt = since ?? Date.now()
    const tick = () => {
      setElapsedSec(Math.floor((Date.now() - startedAt) / 1000))
    }
    tick()
    const id = window.setInterval(tick, 1000)
    return () => {
      window.clearInterval(id)
      setElapsedSec(null)
    }
  }, [active, since])

  return active ? elapsedSec : null
}
