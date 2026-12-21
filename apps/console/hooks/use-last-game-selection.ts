'use client'

import { useEffect, useRef } from 'react'
import { useCell } from 'tinybase/ui-react'
import {
  LAST_ACTIVITY_KIND,
  readLastActivity,
  type LastActivityKind,
} from '@virtality/shared/types'

/**
 * Opens the Games card on the patient's last game (their Last Activity), as
 * the home Session Picker does. Once per patient, and only for a game still
 * in the catalog; a game already picked (a Launch Intent) is kept.
 */
export function useLastGameSelection({
  patientId,
  games,
  selectedGameId,
  setSelectedGameId,
}: {
  patientId: string
  games: { id: string }[]
  selectedGameId: string | null
  setSelectedGameId: (gameId: string) => void
}) {
  const lastActivity = readLastActivity({
    lastActivityKind: useCell('patients', patientId, 'lastActivityKind') as
      | LastActivityKind
      | undefined,
    lastActivityId: useCell('patients', patientId, 'lastActivityId') as
      | string
      | undefined,
  })
  const lastGameId =
    lastActivity?.kind === LAST_ACTIVITY_KIND.Game ? lastActivity.id : null
  const restoredFor = useRef<string | null>(null)

  useEffect(() => {
    if (restoredFor.current === patientId || !lastGameId) return
    if (!games.some((game) => game.id === lastGameId)) return
    restoredFor.current = patientId
    if (selectedGameId === null) setSelectedGameId(lastGameId)
  }, [patientId, lastGameId, games, selectedGameId, setSelectedGameId])
}
