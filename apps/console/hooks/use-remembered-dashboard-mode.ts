'use client'
import { useCell, useStore } from 'tinybase/ui-react'
import { parseDashboardMode } from '@/lib/dashboard-mode'
import type { DashboardMode } from '@/types/models'

/**
 * Per-patient memory of the last dashboard mode, kept on the patient's row in
 * the TinyBase `patients` table next to the last program, avatar and map.
 */
export function useRememberedDashboardMode(patientId: string) {
  const store = useStore()
  // Games included: a game still loaded on the headset is picked back up
  // after a reload (ADR 0012), and an idle one reopens the Games card.
  const rememberedMode = parseDashboardMode(
    useCell('patients', patientId, 'lastDashboardMode'),
  )

  const rememberMode = (mode: DashboardMode) => {
    if (!patientId) return
    store?.setCell('patients', patientId, 'lastDashboardMode', mode)
  }

  return { rememberedMode, rememberMode }
}
