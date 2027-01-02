import { PatientLocalData, ProgramStatus } from '@/types/models'
import { subscribe } from '@/lib/device-event-controller'
import {
  PROGRAM_EVENT,
  ROOM_EVENT,
  SYSTEM_EVENT,
} from '@virtality/shared/types'
import { RefObject, useEffect } from 'react'
import { Store } from 'tinybase'
import { notify } from '@/lib/notify'
import usePlotData from '@/hooks/use-plot-data'
import useSessionFlowRefs from './use-session-flow-refs'
import usePendingExerciseChange from './use-pending-exercise-change'
import useSessionPlot from './use-session-plot'
import useSessionPersistence from './use-session-persistence'
import useSessionWorkingCopySync from './use-session-working-copy-sync'
import useExerciseSkipRequest from './use-exercise-skip-request'
import useSessionStartAck from './use-session-start-ack'
import useExerciseProgressHandlers from './use-exercise-progress-handlers'
import useSessionEndHandlers from './use-session-end-handlers'
import useHeadsetReattach from './use-headset-reattach'
import type { DashboardHandler, DashboardState } from './types'

interface usePatientDashboardSocketSetupProps {
  state: DashboardState
  handler: DashboardHandler
  patientId: string
  store?: Store
  currExercise: RefObject<number>
  patientLocalData: PatientLocalData
  plot: ReturnType<typeof usePlotData>
}

// The only adapter between the headset socket and `skip-safe-progress-flow`.
// The hooks in this folder each own one part of a live session; this one wires
// them to the socket events.
const usePatientDashboardSocketSetup = ({
  state,
  handler,
  patientId,
  store,
  currExercise,
  plot,
}: usePatientDashboardSocketSetupProps) => {
  const { programState, exercises, selectedDevice, activeExerciseData } = state
  const {
    setProgramState,
    setActiveExerciseData,
    updatePatientDashboardState,
  } = handler
  const socket = selectedDevice?.socket

  const flow = useSessionFlowRefs(currExercise)
  const pendingChange = usePendingExerciseChange({
    flow,
    exercises,
    updatePatientDashboardState,
  })
  const sessionPlot = useSessionPlot({ flow, exercises, plot })
  const persistence = useSessionPersistence(patientId)

  const resetSessionState = () => {
    flow.resetSessionRefs()
    pendingChange.clearPendingExerciseChange()
  }

  const { requestForwardBackSkip, requestDirectExerciseSelection } =
    useExerciseSkipRequest({
      flow,
      pendingChange,
      persistRemoteUpserts: persistence.persistRemoteUpserts,
      programState,
      exercises,
      selectedDevice,
    })

  const { handleStartAck } = useSessionStartAck({
    state,
    setProgramState,
    patientId,
    flow,
    resetSessionState,
    progressDataClear: sessionPlot.progressDataClear,
    startPatientSessionFromAck: persistence.startPatientSessionFromAck,
  })

  const {
    handleChangeExercise,
    handleChangeExerciseAck,
    handleRepEnd,
    handleSetEnd,
  } = useExerciseProgressHandlers({
    flow,
    pendingChange,
    sessionPlot,
    persistRemoteUpserts: persistence.persistRemoteUpserts,
    exercises,
    activeExerciseData,
    setActiveExerciseData,
    patientId,
    store,
  })

  const {
    handleEnd,
    handleEndAck,
    finishWithoutHeadset,
    handleUnexpectedSessionEnd,
  } = useSessionEndHandlers({
    flow,
    resetSessionState,
    persistence,
    socket,
    programState,
    activeExerciseData,
    setProgramState,
    updatePatientDashboardState,
  })

  const {
    headsetAway,
    handleMemberLeft,
    handleRoomComplete,
    handlePauseAck,
    requestSessionEnd,
  } = useHeadsetReattach({
    flow,
    selectedDevice,
    programState,
    setProgramState,
    interruptSession: handleUnexpectedSessionEnd,
    finishSession: finishWithoutHeadset,
  })

  const handleWarmupStartAck = () => {
    setProgramState(ProgramStatus.START)
  }

  const handleWarmupEndAck = () => {
    setProgramState(ProgramStatus.END)
  }

  const handleCalibrateHeightAck = () => {
    notify.success({ key: 'toast.heightCalibrated', ns: 'patient-dashboard' })
  }

  const handleResetPositionAck = () => {
    notify.success({ key: 'toast.positionReset', ns: 'patient-dashboard' })
  }

  // Apply to all sends one SettingsChange per exercise, so acks arrive in a burst.
  const handleSettingsChangeAck = () => {
    notify.success(
      { key: 'toast.settingsChanged', ns: 'patient-dashboard' },
      { toastId: 'settings-changed' },
    )
  }

  const handleNotifyDoctor = () => {
    notify.attention({
      key: 'toast.patientNeedsAttention',
      ns: 'patient-dashboard',
    })
  }

  /** Shows live settings applied to the running exercise in the panel and chart. */
  const applyCurrentExerciseSettings = ({
    reps,
    sets,
  }: {
    reps: number
    sets: number
  }) => {
    setActiveExerciseData({
      ...activeExerciseData,
      totalReps: reps,
      totalSets: sets,
    })

    if (
      programState === ProgramStatus.START ||
      programState === ProgramStatus.PAUSE
    ) {
      sessionPlot.resizeCurrentExercisePlot(reps)
    }
  }

  useSessionWorkingCopySync({ flow, programState, exercises })

  useEffect(() => {
    if (!socket) return

    return subscribe(
      socket,
      { ...PROGRAM_EVENT, ...ROOM_EVENT, ...SYSTEM_EVENT },
      {
        // PROGRAM_EVENT
        StartAck: handleStartAck,
        PauseAck: handlePauseAck,
        End: handleEnd,
        EndAck: handleEndAck,
        ChangeExercise: handleChangeExercise,
        ChangeExerciseAck: handleChangeExerciseAck,
        RepEnd: handleRepEnd,
        SetEnd: handleSetEnd,
        WarmupStartAck: handleWarmupStartAck,
        WarmupEndAck: handleWarmupEndAck,
        CalibrateHeightAck: handleCalibrateHeightAck,
        ResetPositionAck: handleResetPositionAck,
        SettingsChangeAck: handleSettingsChangeAck,

        // ROOM_EVENT
        MemberLeft: handleMemberLeft,
        RoomComplete: handleRoomComplete,

        // SYSTEM_EVENT
        NotifyDoctor: handleNotifyDoctor,
      },
    )

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, socket])

  return {
    patientSessionId: flow.patientSessionIdRef,
    requestForwardBackSkip,
    requestDirectExerciseSelection,
    applyCurrentExerciseSettings,
    headsetAway,
    requestSessionEnd,
  }
}

export default usePatientDashboardSocketSetup
