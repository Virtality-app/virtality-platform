'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useRow, useStore } from 'tinybase/ui-react'
import { useGameList } from '@virtality/react-query'
import {
  LAST_ACTIVITY_KIND,
  readLastActivity,
  toLastActivityCells,
} from '@virtality/shared/types'
import type { PatientLocalData } from '@/types/models'
import { trackAnalyticsEvent } from '@/lib/analytics-contract'
import {
  clearRemovedHomePick,
  emptyHomePickerSelection,
  homeLaunchHref,
  isHeadsetSelectable,
  QUICK_START_PROGRAM_ID,
  isSameHomePickerSelection,
  pickFromLastActivity,
  reconcileHomePickerSelection,
  summarizeHomePicker,
  type HomePickerSelection,
  type HomePickerTab,
} from '@/lib/home-session-picker'
import {
  homePickerHref,
  readHomePickerSeed,
  readHomePickerTab,
  withoutHomePickerParams,
} from '@/lib/home-picker-return'
import type { HomeDashboardData } from './use-home-dashboard-data'
import { resolveGamesEnabled } from '@/lib/games-feature'

/**
 * Local state of the three-step picker. The choice is handed to the patient
 * dashboard the same way it remembers its own: through the patient's local
 * row (Last Activity, `lastProgram` / `lastHeadset`), then a navigation.
 */
export function useStartSessionPicker(data: HomeDashboardData) {
  const router = useRouter()
  const store = useStore()
  const searchParams = useSearchParams()
  // What the dashboard was opened with, e.g. a patient just created from it.
  // Kept until the clinician picks something, since a new item can be missing
  // from the lists until they refetch.
  const [seed, setSeed] = useState(() => readHomePickerSeed(searchParams))
  const [selection, setSelection] = useState<HomePickerSelection>(() => ({
    ...emptyHomePickerSelection,
    ...seed,
  }))
  const [patientQuery, setPatientQuery] = useState('')
  // Which list the "What" step shows; a Last Activity pick opens its own.
  // With Games off, nothing opens on Games and no game can be picked.
  const gamesEnabled = resolveGamesEnabled()
  const [initialTab] = useState<HomePickerTab>(() =>
    gamesEnabled ? readHomePickerTab(searchParams) : 'program',
  )
  const [chosenTab, setChosenTab] = useState<HomePickerTab>(initialTab)
  const gameList = useGameList()
  const games = useMemo(() => gameList.data?.games ?? [], [gameList.data])
  // Undefined until the catalog arrives, so a pick is not judged missing early.
  // Undefined while loading; empty when the list failed, since no game can
  // then be verified as published.
  const gameIds = useMemo(
    () =>
      !gamesEnabled
        ? []
        : gameList.data
          ? gameList.data.games.map((g) => g.id)
          : gameList.isError
            ? []
            : undefined,
    [gamesEnabled, gameList.data, gameList.isError],
  )
  // True once the clinician (or the URL they arrived with) chose a program or
  // game; until then the pick is Last Activity's and is worked out again
  // whenever what it depends on changes, such as the game list arriving.
  const [pickMade, setPickMade] = useState(
    Boolean(seed.programId || seed.gameId) || initialTab === 'game',
  )

  const { isLoading, patients, programs, devices, presenceById, summary } = data

  // The seed lives in state now; drop it from the URL so a reload starts clean.
  useEffect(() => {
    if (Object.keys(seed).length === 0) return
    const query = withoutHomePickerParams(
      new URLSearchParams(window.location.search),
    )
    router.replace(query ? `/?${query}` : '/', { scroll: false })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const patientLocalData = useRow(
    'patients',
    selection.patientId ?? '',
  ) as Partial<PatientLocalData>

  const { lastActivityKind, lastActivityId } = patientLocalData
  const lastActivity = useMemo(
    () => readLastActivity({ lastActivityKind, lastActivityId }),
    [lastActivityKind, lastActivityId],
  )
  // A patient whose Last Activity is a game opens on Games straight away, in
  // the render that picks them, even while the list loads. It falls back to
  // Programs only once the game proves unpublished or the list failed.
  const rememberedGameOpen =
    !pickMade &&
    lastActivity?.kind === LAST_ACTIVITY_KIND.Game &&
    (!gameIds || gameIds.includes(lastActivity.id))
  const tab: HomePickerTab = rememberedGameOpen ? 'game' : chosenTab

  // Default to whoever had the last session; a lone patient needs no choice.
  useEffect(() => {
    if (selection.patientId || patients.length === 0) return
    const lastPatientId = summary.lastSession?.patientId
    const fallback =
      patients.find((patient) => patient.id === lastPatientId) ?? patients[0]
    if (fallback && (lastPatientId || patients.length === 1)) {
      setSelection((prev) => ({ ...prev, patientId: fallback.id }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patients, summary.lastSession?.patientId])

  // When the patient changes, restore what they last used.
  useEffect(() => {
    if (!selection.patientId || isLoading) return
    const lastProgram = patientLocalData.lastProgram
    const lastHeadset = patientLocalData.lastHeadset
    const onlyDevice = devices.length === 1 ? devices[0]?.data.id : undefined

    const programIds = programs.map((program) => program.id)
    // Last Activity, else the Last Used Program; null while the game list loads.
    const remembered = pickMade
      ? null
      : pickFromLastActivity(lastActivity, lastProgram, { programIds, gameIds })

    // Presence polling hands back a fresh map every render, so only commit a
    // new selection when something actually changed.
    setSelection((prev) => {
      const next = reconcileHomePickerSelection(
        {
          ...prev,
          ...(remembered ?? {}),
          deviceId:
            prev.deviceId ?? seed.deviceId ?? lastHeadset ?? onlyDevice ?? null,
        },
        {
          programIds,
          gameIds,
          deviceIds: devices
            .filter(({ data }) =>
              isHeadsetSelectable(presenceById[data.id] ?? 'unpaired'),
            )
            .map(({ data }) => data.id),
        },
      )
      return isSameHomePickerSelection(prev, next) ? prev : next
    })
  }, [
    selection.patientId,
    isLoading,
    seed,
    pickMade,
    patientLocalData.lastProgram,
    lastActivity,
    patientLocalData.lastHeadset,
    programs,
    gameIds,
    devices,
    presenceById,
  ])

  const selectPatient = (patientId: string) => {
    setSeed({})
    setPickMade(false)
    setChosenTab('program')
    setSelection({ ...emptyHomePickerSelection, patientId })
  }
  const selectProgram = (programId: string) => {
    setSeed({})
    setPickMade(true)
    setChosenTab('program')
    setSelection((prev) => ({ ...prev, programId, gameId: null }))
  }
  const selectGame = (gameId: string) => {
    setSeed({})
    setPickMade(true)
    setChosenTab('game')
    setSelection((prev) => ({ ...prev, gameId, programId: null }))
  }
  // Switching tabs drops the other kind's pick, so the tab you see is what
  // launches, what the summary names and what a round trip brings back.
  const changeTab = (next: HomePickerTab) => {
    setSeed({})
    setPickMade(true)
    setChosenTab(next)
    setSelection((prev) =>
      next === 'game'
        ? { ...prev, programId: null }
        : { ...prev, gameId: null },
    )
  }
  const selectDevice = (deviceId: string) => {
    setSeed({})
    setSelection((prev) => ({ ...prev, deviceId }))
  }

  // A deleted patient or retired program can no longer stay picked.
  const patientDeleted = (patientId: string) =>
    setSelection((prev) => clearRemovedHomePick(prev, 'patientId', patientId))
  const programRetired = (programId: string) =>
    setSelection((prev) => clearRemovedHomePick(prev, 'programId', programId))

  const selectedPatient = patients.find((p) => p.id === selection.patientId)
  const selectedProgram = programs.find((p) => p.id === selection.programId)
  const rememberedActivity = readLastActivity(patientLocalData)
  const lastGameId =
    rememberedActivity?.kind === LAST_ACTIVITY_KIND.Game
      ? rememberedActivity.id
      : null
  const selectedGame = games.find((g) => g.id === selection.gameId)
  const selectedDevice = devices.find((d) => d.data.id === selection.deviceId)

  const pickerSummary = useMemo(
    () =>
      summarizeHomePicker(selection, {
        patientId: selectedPatient?.name,
        programId:
          selection.programId === QUICK_START_PROGRAM_ID
            ? 'Quick Start'
            : selectedProgram?.name,
        gameId: selectedGame?.title,
        deviceId: selectedDevice?.data.name,
      }),
    [selection, selectedPatient, selectedProgram, selectedGame, selectedDevice],
  )

  // A game can only launch once the catalog confirms it is still published
  // (a game id from the URL, or one picked before the list loaded, is not).
  const gameConfirmed =
    !selection.gameId || Boolean(gameIds?.includes(selection.gameId))
  const launchHref = gameConfirmed ? homeLaunchHref(selection) : null

  const launch = () => {
    if (!launchHref || !selection.patientId || !store) return
    const patientId = selection.patientId
    const lastActivity = readLastActivity(patientLocalData)
    if (selection.gameId) {
      // Last Used Program stays as it was; only Last Activity moves to the game.
      for (const [cell, value] of Object.entries(
        toLastActivityCells({
          kind: LAST_ACTIVITY_KIND.Game,
          id: selection.gameId,
        }),
      )) {
        store.setCell('patients', patientId, cell, value)
      }
    } else if (selection.programId === QUICK_START_PROGRAM_ID) {
      store.delCell('patients', patientId, 'lastProgram')
      // Quick Start has no program to come back to.
      store.delCell('patients', patientId, 'lastActivityKind')
      store.delCell('patients', patientId, 'lastActivityId')
    } else if (selection.programId) {
      store.setCell('patients', patientId, 'lastProgram', selection.programId)
      for (const [cell, value] of Object.entries(
        toLastActivityCells({
          kind: LAST_ACTIVITY_KIND.Program,
          id: selection.programId,
        }),
      )) {
        store.setCell('patients', patientId, cell, value)
      }
    }
    if (selection.deviceId) {
      store.setCell(
        'patients',
        selection.patientId,
        'lastHeadset',
        selection.deviceId,
      )
    }
    const repeatsLastActivity = selection.gameId
      ? lastActivity?.kind === LAST_ACTIVITY_KIND.Game &&
        lastActivity.id === selection.gameId
      : lastActivity?.kind === LAST_ACTIVITY_KIND.Program &&
        lastActivity.id === selection.programId
    trackAnalyticsEvent('session_picker_launched', {
      ...(selection.gameId
        ? { activity_kind: 'game' as const, game_id: selectedGame?.gameKey }
        : {
            activity_kind: 'program' as const,
            program_source:
              selection.programId === QUICK_START_PROGRAM_ID
                ? ('quick_start' as const)
                : ('reusable_program' as const),
          }),
      has_headset: Boolean(selection.deviceId),
      reused_last_program:
        selection.programId != null &&
        selection.programId === patientLocalData.lastProgram,
      reused_last_activity: repeatsLastActivity,
    })
    router.push(launchHref)
  }

  return {
    selection,
    patientQuery,
    setPatientQuery,
    selectPatient,
    tab,
    setTab: changeTab,
    games,
    gamesLoading: gameList.isLoading,
    gamesError: gameList.isError,
    gamesRetrying: gameList.isFetching,
    retryGames: () => void gameList.refetch(),
    selectProgram,
    selectGame,
    selectDevice,
    patientDeleted,
    programRetired,
    lastProgramId: patientLocalData.lastProgram ?? null,
    lastGameId,
    pickerSummary,
    canLaunch: launchHref !== null,
    launch,
    /** Where a create page sends the clinician back to, with this selection. */
    returnTo: homePickerHref(selection, tab),
  }
}

export type StartSessionPicker = ReturnType<typeof useStartSessionPicker>
