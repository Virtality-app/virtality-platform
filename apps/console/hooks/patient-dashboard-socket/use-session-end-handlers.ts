import { ProgramStatus } from '@/types/models'
import { PROGRAM_EVENT } from '@virtality/shared/types'
import { notify } from '@/lib/notify'
import { clientLog, errorAttributes } from '@/lib/client-log'
import {
  completeSessionInFlow,
  interruptSessionInFlow,
} from '@/lib/skip-safe-progress-flow'
import type { SessionFlowRefs } from './use-session-flow-refs'
import type { SessionPersistence } from './use-session-persistence'
import type { DashboardHandler, DashboardState } from './types'

/** `noHeadset`: the clinician ended it and the headset was away or silent. */
type SessionEndTrigger = 'end' | 'endAck' | 'noHeadset'

interface useSessionEndHandlersProps {
  flow: SessionFlowRefs
  resetSessionState: () => void
  persistence: SessionPersistence
  socket: NonNullable<DashboardState['selectedDevice']>['socket'] | undefined
  programState: DashboardState['programState']
  activeExerciseData: DashboardState['activeExerciseData']
  setProgramState: DashboardHandler['setProgramState']
  updatePatientDashboardState: DashboardHandler['updatePatientDashboardState']
}

const useSessionEndHandlers = ({
  flow,
  resetSessionState,
  persistence,
  socket,
  programState,
  activeExerciseData,
  setProgramState,
  updatePatientDashboardState,
}: useSessionEndHandlersProps) => {
  const { persistRemoteUpserts, interruptPatientSession } = persistence

  const clearedActiveExerciseData = {
    ...activeExerciseData,
    currentRep: 0,
    currentSet: 0,
    totalReps: 0,
    totalSets: 0,
  }

  const openCompletionDialog = async (trigger: SessionEndTrigger) => {
    const sessionIdForCompletion = flow.patientSessionIdRef.current

    if (!sessionIdForCompletion) {
      // No session to finish: a second End/EndAck after the first opened the
      // dialog, or a program that started before this page loaded. Opening
      // the dialog would show one no button can close, and would clear the
      // id of a dialog already open.
      clientLog.warn('console.session_end.no_session', { trigger })
      setProgramState(ProgramStatus.END)
      return
    }

    clientLog.info('console.session_end.received', {
      trigger,
      patientSessionId: sessionIdForCompletion,
      exerciseRowCount: flow.sessionExerciseRowsRef.current.length,
    })

    if (flow.sessionExerciseRowsRef.current.length > 0) {
      try {
        const result = completeSessionInFlow(flow.readFlowState())
        await persistRemoteUpserts(result.remoteUpserts)
        flow.writeFlowState(result.state)
      } catch (error) {
        // Still open the dialog: the session can be finished without the
        // last exercise's progress, and it can't be finished at all if the
        // dialog never shows.
        clientLog.error('console.session_end.progress_save.failed', {
          trigger,
          patientSessionId: sessionIdForCompletion,
          ...errorAttributes(error),
        })
        notify.error({
          key: 'toast.endProgressSaveFailed',
          ns: 'patient-dashboard',
        })
      }
    }

    resetSessionState()
    updatePatientDashboardState({
      programState: ProgramStatus.END,
      completionSessionId: sessionIdForCompletion,
      isDialogOpen: true,
      activeExerciseData: clearedActiveExerciseData,
    })
  }

  const handleEnd = async () => {
    socket?.emit(PROGRAM_EVENT.EndAck)
    await openCompletionDialog('end')
  }

  const handleEndAck = async () => {
    // A late answer about the previous program must not cancel a new launch.
    if (
      programState === ProgramStatus.LAUNCHING &&
      !flow.patientSessionIdRef.current
    ) {
      return
    }
    await openCompletionDialog('endAck')
  }

  const finishWithoutHeadset = () => openCompletionDialog('noHeadset')

  const handleUnexpectedSessionEnd = async () => {
    const sessionId = flow.patientSessionIdRef.current

    if (!sessionId) {
      setProgramState(ProgramStatus.END)
      return
    }

    try {
      const result = interruptSessionInFlow(flow.readFlowState())
      await persistRemoteUpserts(result.remoteUpserts)
      flow.writeFlowState(result.state)
      await interruptPatientSession({ id: sessionId })
      clientLog.warn('console.session_end.interrupted', {
        patientSessionId: sessionId,
      })
      notify.error({ key: 'toast.sessionInterrupted', ns: 'patient-dashboard' })
    } catch (error) {
      clientLog.error('console.session_end.interrupt_save.failed', {
        patientSessionId: sessionId,
        ...errorAttributes(error),
      })
      notify.error({
        key: 'toast.interruptedSaveFailed',
        ns: 'patient-dashboard',
      })
    } finally {
      flow.setConfirmedExerciseIndex(0)
      resetSessionState()
      updatePatientDashboardState({
        programState: ProgramStatus.END,
        completionSessionId: null,
        isDialogOpen: false,
        activeExerciseData: clearedActiveExerciseData,
      })
    }
  }

  return {
    handleEnd,
    handleEndAck,
    finishWithoutHeadset,
    handleUnexpectedSessionEnd,
  }
}

export default useSessionEndHandlers
