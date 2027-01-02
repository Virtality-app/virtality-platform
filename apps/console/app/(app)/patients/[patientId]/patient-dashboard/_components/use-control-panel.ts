import { useEffect } from 'react'
import { usePatientDashboard } from '@/context/patient-dashboard-context'
import { notify } from '@/lib/notify'
// import { getClientT } from '@/i18n/get-client-t';
import useSocketConnection from '@/hooks/use-socket-connection'
import { useDeviceContext } from '@/context/device-context'
import { useRow, useStore, useValue } from 'tinybase/ui-react'
import { PatientLocalData } from '@/types/models'
import { type ProgramStartPayload } from '@virtality/shared/types'
import useNavigationGuard from '@/hooks/use-navigation-guard'
import {
  useExercise,
  usePatient,
  usePatientSessions,
} from '@virtality/react-query'
import { resolveSavedHeadsetSelection } from '@/lib/patient-dashboard-device-selection'
import {
  canLaunchTreatment,
  getTreatmentLaunchError,
  resolveTreatmentLaunchBlock,
  type TreatmentLaunchBlock,
} from '@/lib/patient-dashboard-treatment-launch'
import { trackAnalyticsEvent } from '@/lib/analytics-contract'
import type {
  LaunchBlockedReason,
  LaunchEntry,
  ProgramSource,
} from '@virtality/analytics'
import type { DashboardMode } from '@/types/models'
import { useVrHeadsetPresence } from '@/hooks/use-vr-headset-presence'
import { useLiveEntitlementStanding } from '@/hooks/use-live-entitlement-standing'
import {
  resolveCurrentExerciseIndex,
  type SkipDirection,
} from '@/lib/session-exercise-skip'
import { resolveSkipControlUiState } from '@/lib/session-exercise-change-ui'
import { useImmersiveVideoSession } from '@/context/immersive-video-session-context'
import { useGameSessionContext } from '@/context/game-session-context'
import {
  canToggleGamePause,
  isGameSessionActive,
} from '@/lib/game-session-state'
import { isLoadBlockedByRoomScan } from '@/lib/room-scan-status'
import {
  toLastActivityCells,
  LAST_ACTIVITY_KIND,
} from '@virtality/shared/types'
import i18next from '@/i18n/i18next'
import type { GameAutoLaunchGate } from '@/lib/patient-dashboard-auto-launch'
import {
  isLeavingImmersiveLocked,
  shouldFollowActiveGame,
} from '@/lib/control-panel-mode'
import type { GameScanAction } from './game-scan-button'
import useCoachSettings from './use-coach-settings'
import { useLaunchIntentFromUrl } from './use-launch-intent-from-url'
import { useAutoConnectHeadset } from './use-auto-connect-headset'

const LAUNCH_BLOCK_REASON: Record<TreatmentLaunchBlock, LaunchBlockedReason> = {
  entitlementPending: 'entitlement_pending',
  entitlementExpired: 'entitlement_expired',
  consoleDisconnected: 'console_disconnected',
  headsetAbsent: 'headset_absent',
}

const useControlPanel = () => {
  const { devices } = useDeviceContext()
  const {
    state,
    handler,
    patientId,
    currExercise,
    requestForwardBackSkip,
    headsetAway,
    requestSessionEnd,
  } = usePatientDashboard()
  const { data: patientSessions } = usePatientSessions({
    input: { patientId },
  })
  const { data: patient } = usePatient({ patientId })
  const { data: defaultExercises } = useExercise()
  // Immersive Sessions don't count, so the number doesn't jump after a video.
  const sessionNumber =
    patientSessions?.filter((session) => session.kind === 'EXERCISE').length ??
    0
  const {
    programState,
    selectedMap,
    selectedMode,
    selectedDevice,
    selectedAvatar,
    exercises,
    activeExerciseData,
    pendingExerciseChange,
    inQuickStart,
  } = state

  const {
    setSelectedMode,
    setSelectedDevice,
    setActiveExerciseData,
    setProgramState,
    setInQuickStart,
  } = handler
  // const { t } = getClientT(['patient-dashboard', 'common']);

  const { connected, connect } = useSocketConnection({
    device: selectedDevice,
  })
  useAutoConnectHeadset({ selectedDevice, connect })
  const headsetPresent = useVrHeadsetPresence(selectedDevice)
  const { playback } = useImmersiveVideoSession()
  const { coachEnabled, changeCoachEnabled, coachToggleDisabled } =
    useCoachSettings({
      patientId,
      programState,
      selectedMode,
      selectedDevice,
      headsetReady: connected && headsetPresent,
    })
  const { canLaunchVr, isPending: entitlementPending } =
    useLiveEntitlementStanding()
  const launchReadiness = {
    consoleConnected: connected,
    headsetPresent,
    entitlementAllowsLaunch: canLaunchVr,
    entitlementPending,
  }
  const treatmentLaunchReady = canLaunchTreatment(launchReadiness)

  const missingSettings = !selectedAvatar || !selectedMap

  const patientLocalData = useRow('patients', patientId) as PatientLocalData
  const lastPairedDeviceId = useValue('lastPairedDeviceId') as
    | string
    | undefined
  const store = useStore()

  useEffect(() => {
    const { selectedDevice: restoredDevice, shouldClearSavedHeadset } =
      resolveSavedHeadsetSelection(
        devices,
        patientLocalData?.lastHeadset ?? lastPairedDeviceId,
      )

    if (shouldClearSavedHeadset) {
      store?.delCell('patients', patientId, 'lastHeadset')
    }

    if (selectedDevice?.data.id !== restoredDevice?.data.id) {
      setSelectedDevice(restoredDevice)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [devices, patientLocalData, lastPairedDeviceId, selectedDevice])

  const programSource: ProgramSource = inQuickStart
    ? 'quick_start'
    : 'reusable_program'

  const trackLaunchBlocked = (reason: LaunchBlockedReason) =>
    trackAnalyticsEvent('session_launch_blocked', {
      reason,
      program_source: programSource,
    })

  const startProgram = (entry: LaunchEntry) => {
    if (!exercises?.length) {
      trackLaunchBlocked('no_exercises')
      return notify.error({
        key: 'toast.selectProgram',
        ns: 'patient-dashboard',
      })
    }

    const launchBlock = resolveTreatmentLaunchBlock(launchReadiness)
    if (launchBlock) {
      trackLaunchBlocked(LAUNCH_BLOCK_REASON[launchBlock])
      return notify.error(getTreatmentLaunchError(launchReadiness)!)
    }

    if (!state.selectedAvatar || !state.selectedMap) {
      trackLaunchBlocked('missing_scene_settings')
      return notify.error({
        key: 'toast.selectAvatarAndMap',
        ns: 'patient-dashboard',
      })
    }

    if (state.programState === 'ready') {
      const dispatchedData = exercises.map((ex) => {
        const newEx = {
          id: ex.exerciseId,
          sets: ex.sets,
          reps: ex.reps,
          restTime: ex.restTime,
          holdTime: ex.holdTime,
          speed: ex.speed,
          romMode: ex.romMode,
        }
        return newEx
      })

      const payload: ProgramStartPayload = {
        exerciseData: dispatchedData,
        settings: {
          avatarId: selectedAvatar?.id ?? '',
          mapId: selectedMap?.id ?? '',
          sessionNumber,
          language: patient?.language,
          coachEnabled,
        },
      }

      setActiveExerciseData({
        id: exercises[0].exerciseId,
        currentRep: 0,
        currentSet: 1,
        totalReps: dispatchedData[0].reps,
        totalSets: dispatchedData[0].sets,
      })

      setProgramState('launching')
      selectedDevice?.events.program.Start(payload)
      trackAnalyticsEvent('session_launch_attempted', {
        mode: selectedMode,
        program_source: programSource,
        exercise_count: exercises.length,
        entry,
      })
    } else {
      selectedDevice?.events.program.Pause()
      if (state.programState === 'started') {
        trackAnalyticsEvent('session_paused', { program_source: programSource })
      } else if (state.programState === 'paused') {
        trackAnalyticsEvent('session_resumed', {
          program_source: programSource,
        })
      }
    }
  }

  const programStart = () => startProgram('manual')

  const gameSession = useGameSessionContext()
  const {
    selectedGame,
    games,
    gamesLoaded,
    selectedGameId,
    setSelectedGameId,
    load,
    unload,
    roomScan,
  } = gameSession
  const gameActive = isGameSessionActive(gameSession.state.status)
  useEffect(() => {
    if (shouldFollowActiveGame(gameSession.state.status, selectedMode)) {
      setSelectedMode('game')
    }
  }, [gameSession.state.status, selectedMode, setSelectedMode])
  // A game that needs a room scan waits for one, and for the headset to say
  // whether it has one. A headset that never answered doesn't block: it
  // checks the room again when it loads the game.
  const roomScanChecking =
    !gameActive &&
    selectedGame?.needsRoomScan === true &&
    roomScan.view === 'checking' &&
    !roomScan.scanning
  const roomScanBlockedReason = !selectedGame?.needsRoomScan
    ? null
    : roomScan.scanning || roomScan.starting
      ? i18next.t('game.scan.loadWhileScanning', { ns: 'patient-dashboard' })
      : roomScanChecking
        ? i18next.t('game.scan.loadWhileChecking', { ns: 'patient-dashboard' })
        : isLoadBlockedByRoomScan(true, roomScan.view)
          ? i18next.t('game.scan.loadBlocked', { ns: 'patient-dashboard' })
          : null
  // While the chosen game waits for a scan, the toolbar offers Scan room in
  // place of Load. Scanning needs the headset, not VR access.
  const gameScan: GameScanAction | null =
    !gameActive &&
    selectedGame?.needsRoomScan &&
    (roomScan.scanning || roomScan.starting || roomScan.view === 'missing')
      ? {
          starting: roomScan.starting,
          scanning: roomScan.scanning,
          disabled: !connected || !headsetPresent,
          onScan: roomScan.startScan,
        }
      : null
  // Same rule as Exercise Mode: console connected, headset present, and the
  // Entitlement Clock (or an admin/tester) allows VR.
  const gameLoadReady =
    treatmentLaunchReady && !gameActive && roomScanBlockedReason == null

  const loadGame = () => {
    if (!selectedGame) return
    const launchError = getTreatmentLaunchError(launchReadiness)
    if (launchError) return notify.error(launchError)
    if (roomScanBlockedReason) return notify.error(roomScanBlockedReason)
    const sent = load({
      gameId: selectedGame.id,
      gameKey: selectedGame.gameKey,
      gameTitle: selectedGame.title,
      language: patient?.language ?? i18next.language ?? 'en',
    })
    if (!sent) return
    // Once per press, and only when the load really went out.
    trackAnalyticsEvent('game_load_requested', {
      game_id: selectedGame.gameKey,
    })
    const cells = toLastActivityCells({
      kind: LAST_ACTIVITY_KIND.Game,
      id: selectedGame.id,
    })
    store?.setCell(
      'patients',
      patientId,
      'lastActivityKind',
      cells.lastActivityKind,
    )
    store?.setCell(
      'patients',
      patientId,
      'lastActivityId',
      cells.lastActivityId,
    )
  }

  const gameAutoLaunchGate = (intentGameId: string): GameAutoLaunchGate => ({
    selectedMode,
    programState,
    gamesLoaded,
    gameExists: games.some((game) => game.id === intentGameId),
    gameSelected: selectedGameId === intentGameId,
    gameIdle: !gameActive,
    launchReady: treatmentLaunchReady && roomScanBlockedReason == null,
  })

  const { autoLaunchArmed } = useLaunchIntentFromUrl({
    gate: {
      selectedMode,
      inQuickStart,
      exerciseCount: exercises?.length ?? 0,
      treatmentLaunchReady,
      missingSettings,
      programState,
    },
    selectedDevice,
    consoleConnected: connected,
    launchError: getTreatmentLaunchError(launchReadiness),
    connect,
    programStart: () => startProgram('launch_intent'),
    setInQuickStart,
    setSelectedMode,
    game: {
      buildGate: gameAutoLaunchGate,
      selectGame: setSelectedGameId,
      loadGame,
    },
  })

  const skipExercise = (direction: SkipDirection) => {
    trackAnalyticsEvent('exercise_skipped', { direction })
    void requestForwardBackSkip(direction)
  }

  const handleWarmupStart = () => {
    if (missingSettings)
      return notify.error({
        key: 'toast.selectAvatarAndMap',
        ns: 'patient-dashboard',
      })

    const launchError = getTreatmentLaunchError({
      consoleConnected: connected,
      headsetPresent,
      entitlementAllowsLaunch: canLaunchVr,
      entitlementPending,
    })
    if (launchError) return notify.error(launchError)

    const payload = {
      settings: {
        avatarId: selectedAvatar!.id,
        sessionNumber,
        mapId: selectedMap!.id,
      },
    }
    if (programState !== 'started') {
      selectedDevice?.events.program.WarmupStart(payload)
      trackAnalyticsEvent('warmup_started', {})
    } else selectedDevice?.events.program.WarmupEnd()
  }

  const isProgramActive = programState === 'started'
  const isProgramInactive = programState === 'ready'
  const isProgramPaused = programState === 'paused'
  const isProgramLaunching = programState === 'launching'
  const isMain = selectedMode === 'main'
  const currentExerciseIndex = resolveCurrentExerciseIndex({
    exercises,
    activeExerciseId: activeExerciseData.id,
    fallbackIndex: currExercise.current,
  })
  const exerciseCount = exercises?.length ?? 0
  const skipControlState = {
    currentExerciseIndex,
    exerciseCount,
    pendingExerciseChange,
  }
  const forwardSkipControl = resolveSkipControlUiState({
    ...skipControlState,
    direction: 'forward',
  })
  const backSkipControl = resolveSkipControlUiState({
    ...skipControlState,
    direction: 'back',
  })
  const isSkipBlockedByProgramState =
    isProgramInactive || isProgramPaused || isProgramLaunching

  // The connection outlives the page; only a running session or video
  // ties the clinician here, and leaving ends it on the headset.
  const sessionRunning =
    !isProgramInactive ||
    isLeavingImmersiveLocked(playback.state.status) ||
    gameActive
  const { guard } = useNavigationGuard(connected && sessionRunning, () => {
    selectedDevice?.socket.disconnect()
  })

  const toggleCoach = (enabled: boolean) => {
    changeCoachEnabled(enabled)
    trackAnalyticsEvent('coach_toggled', { enabled })
  }

  const selectMode = (mode: DashboardMode) => {
    setSelectedMode(mode)
    trackAnalyticsEvent('dashboard_mode_selected', { mode })
  }

  return {
    coachEnabled,
    changeCoachEnabled: toggleCoach,
    coachToggleDisabled,
    devices,
    connected,
    selectedMode,
    setSelectedMode: selectMode,
    programState,
    isProgramPaused,
    isProgramInactive,
    isProgramActive,
    isProgramLaunching,
    treatmentLaunchReady,
    autoLaunchArmed,
    programStart,
    programEnd: requestSessionEnd,
    headsetAway,
    handleWarmupStart,
    skipExercise,
    forwardSkipControl,
    backSkipControl,
    isSkipBlockedByProgramState,
    isMain,
    currentExerciseIndex,
    exerciseCount,
    activeExerciseData,
    pendingExerciseChange,
    exercises,
    defaultExercises,
    selectedDevice,
    missingSettings,
    guard,
    gameActive,
    gameStatus: gameSession.state.status,
    gameLoadEnabled: gameLoadReady && selectedGame != null,
    gameScan,
    gameLoadChecking: roomScanChecking,
    gameLoadBlockedReason: gameActive
      ? null
      : selectedGame == null
        ? i18next.t('game.selectGameFirst', { ns: 'patient-dashboard' })
        : (getTreatmentLaunchError(launchReadiness) ?? roomScanBlockedReason),
    loadGame,
    unloadGame: unload,
    gamePaused: gameSession.state.paused,
    gamePausePending: gameSession.state.pausePending,
    gamePauseEnabled: canToggleGamePause(gameSession.state),
    toggleGamePause: gameSession.togglePause,
  }
}

export default useControlPanel
