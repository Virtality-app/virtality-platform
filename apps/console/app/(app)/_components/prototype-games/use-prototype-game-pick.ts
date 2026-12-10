'use client'

// PROTOTYPE — throwaway. Adds a game choice and a fake Last Activity on top of
// the real Session Picker state. Nothing is saved; Launch only shows a toast.

import { useState } from 'react'
import { notify } from '@/lib/notify'
import type { StartSessionPicker } from '../use-start-session-picker'
import type { HomeDashboardData } from '../use-home-dashboard-data'
import { PROTOTYPE_GAMES, type PrototypeActivity } from './prototype-games-data'

export function usePrototypeGamePick(
  picker: StartSessionPicker,
  data: HomeDashboardData,
) {
  // Pretend the patient's Last Activity was the game, so the picker opens on it.
  const [lastActivity, setLastActivity] = useState<PrototypeActivity>('game')
  const [activity, setActivity] = useState<PrototypeActivity | null>('game')
  const [gameId, setGameId] = useState<string | null>(
    PROTOTYPE_GAMES[0]?.id ?? null,
  )

  const selectGame = (id: string) => {
    setActivity('game')
    setGameId(id)
  }
  const selectProgram = (id: string) => {
    setActivity('program')
    picker.selectProgram(id)
  }

  const game = PROTOTYPE_GAMES.find((g) => g.id === gameId)
  const patient = data.patients.find((p) => p.id === picker.selection.patientId)
  const device = data.devices.find(
    (d) => d.data.id === picker.selection.deviceId,
  )

  const isGame = activity === 'game'
  const canLaunch = isGame
    ? Boolean(patient && game && device)
    : picker.canLaunch && activity === 'program'

  const chosen = isGame
    ? [patient?.name, game?.title, device?.data.name].filter(Boolean)
    : picker.pickerSummary.chosen

  const launch = () => {
    if (!isGame) {
      picker.launch()
      return
    }
    setLastActivity('game')
    notify.info(
      `Prototype: would open /patients/${patient?.id}/patient-dashboard?launch=1&mode=games&game=${game?.id}`,
    )
  }

  return {
    activity,
    setActivity,
    lastActivity,
    setLastActivity,
    gameId,
    selectGame,
    selectProgram,
    isGame,
    canLaunch,
    chosen: chosen as string[],
    missing: isGame ? null : picker.pickerSummary.missing,
    launch,
  }
}

export type PrototypeGamePick = ReturnType<typeof usePrototypeGamePick>
