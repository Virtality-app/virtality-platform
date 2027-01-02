import { useEffect, useRef, useState } from 'react'
import { ProgramStatus } from '@/types/models'
import { clientLog } from '@/lib/client-log'
import type { SessionFlowRefs } from './use-session-flow-refs'
import type { DashboardHandler, DashboardState } from './types'

/**
 * How long a headset that drops mid-session may take to rejoin before the
 * session is interrupted. Longer than a game's wait: an interruption is final,
 * and the headset keeps its program paused for as long as it takes.
 */
export const SESSION_REATTACH_WAIT_MS = 60_000
/** How long a rejoined headset has to report the pause its own drop caused. */
export const REJOIN_PAUSE_ACK_WAIT_MS = 5_000
/** How long the headset has to confirm End before the session ends without it. */
export const SESSION_END_ACK_TIMEOUT_MS = 10_000

/**
 * - `away`: the headset left and the session is held open for it.
 * - `rejoined`: it is back, and its `programPauseAck` is still to come.
 * - `ending`: the session is being saved without the headset.
 */
type ReattachPhase = 'away' | 'rejoined' | 'ending'

interface useHeadsetReattachProps {
  flow: SessionFlowRefs
  selectedDevice: DashboardState['selectedDevice']
  programState: DashboardState['programState']
  setProgramState: DashboardHandler['setProgramState']
  /** Saves progress and interrupts the session, or just resets if none is open. */
  interruptSession: () => Promise<void>
  /** Saves progress and opens the completion dialog. */
  finishSession: () => Promise<void>
}

/** Holds a started session open while its headset is briefly gone. */
const useHeadsetReattach = (props: useHeadsetReattachProps) => {
  // Timers and cleanups outlive the render that created them.
  const latest = useRef(props)
  latest.current = props
  const { flow, selectedDevice, programState, setProgramState } = props
  const socket = selectedDevice?.socket

  const [phase, setPhaseState] = useState<ReattachPhase | null>(null)
  const phaseRef = useRef<ReattachPhase | null>(null)
  const waitTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const endTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // The session ended while the headset was away, so it may come back still
  // holding the paused program: end that program when it does.
  const programLeftOnHeadsetRef = useRef(false)

  const clearTimer = (timer: typeof waitTimeoutRef) => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }

  const setPhase = (next: ReattachPhase | null) => {
    clearTimer(waitTimeoutRef)
    phaseRef.current = next
    setPhaseState(next)
  }

  const endWithoutHeadset = async (end: () => Promise<void>) => {
    programLeftOnHeadsetRef.current = phaseRef.current === 'away'
    setPhase('ending')
    try {
      await end()
    } finally {
      setPhase(null)
    }
  }

  const handleMemberLeft = async () => {
    const patientSessionId = flow.patientSessionIdRef.current
    // Nothing was saved for a launch the headset never confirmed.
    if (!patientSessionId) return latest.current.interruptSession()
    if (phaseRef.current === 'ending') return

    clientLog.warn('console.session.headset_left', { patientSessionId })
    setPhase('away')
    waitTimeoutRef.current = setTimeout(() => {
      void endWithoutHeadset(latest.current.interruptSession)
    }, SESSION_REATTACH_WAIT_MS)
  }

  const handleRoomComplete = () => {
    if (programLeftOnHeadsetRef.current) {
      programLeftOnHeadsetRef.current = false
      selectedDevice?.events.program.End()
      return
    }
    if (phaseRef.current !== 'away') return
    // An End sent just before the drop may never have arrived.
    if (endTimeoutRef.current) selectedDevice?.events.program.End()

    clientLog.info('console.session.headset_returned', {
      patientSessionId: flow.patientSessionIdRef.current,
      programState,
    })
    // A program that was already paused needs no ack: the headset reports
    // only a pause its own drop caused.
    if (programState !== ProgramStatus.START) return setPhase(null)

    setPhase('rejoined')
    waitTimeoutRef.current = setTimeout(() => {
      // Older headset builds pause on a drop without reporting it.
      setPhase(null)
      latest.current.setProgramState(ProgramStatus.PAUSE)
    }, REJOIN_PAUSE_ACK_WAIT_MS)
  }

  const handlePauseAck = () => {
    if (phaseRef.current === 'rejoined') {
      setPhase(null)
      setProgramState(ProgramStatus.PAUSE)
      return
    }
    // A late ack must not revive a program that is over.
    if (programState === ProgramStatus.START) {
      setProgramState(ProgramStatus.PAUSE)
    } else if (programState === ProgramStatus.PAUSE) {
      setProgramState(ProgramStatus.START)
    }
  }

  /** The clinician's End. Works without an answer from the headset. */
  const requestSessionEnd = () => {
    const patientSessionId = flow.patientSessionIdRef.current
    if (phaseRef.current === 'ending') return
    if (phaseRef.current === 'away') {
      void endWithoutHeadset(latest.current.finishSession)
      return
    }

    selectedDevice?.events.program.End()
    clearTimer(endTimeoutRef)
    if (!patientSessionId) return
    // A headset app that restarted has no program to end and never answers.
    endTimeoutRef.current = setTimeout(() => {
      endTimeoutRef.current = null
      if (flow.patientSessionIdRef.current !== patientSessionId) return
      if (phaseRef.current === 'ending') return
      clientLog.warn('console.session_end.no_answer', { patientSessionId })
      void endWithoutHeadset(latest.current.finishSession)
    }, SESSION_END_ACK_TIMEOUT_MS)
  }

  // Leaving the dashboard or changing headset gives up the wait.
  useEffect(
    () => () => {
      clearTimer(endTimeoutRef)
      const waiting =
        phaseRef.current === 'away' || phaseRef.current === 'rejoined'
      if (waiting) void endWithoutHeadset(latest.current.interruptSession)
      programLeftOnHeadsetRef.current = false
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [socket],
  )

  return {
    /** The session is held open, and the headset can't take commands. */
    headsetAway: phase !== null,
    handleMemberLeft,
    handleRoomComplete,
    handlePauseAck,
    requestSessionEnd,
  }
}

export default useHeadsetReattach
