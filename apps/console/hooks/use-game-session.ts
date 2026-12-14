'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  GAME_EVENT,
  ROOM_EVENT,
  parseGameLoadFailedPayload,
  parseGameRunEndPayload,
  parseGameRunStartPayload,
  parseGameStatePayload,
  type GameLoadFailedReason,
  type GameRoomProblem,
  type GameStatePayload,
} from '@virtality/shared/types'
import {
  getQueryClient,
  useEndGameSession,
  useORPC,
  useRecordGameRun,
  useStartGameSession,
} from '@virtality/react-query'
import { subscribe } from '@/lib/device-event-controller'
import { notify } from '@/lib/notify'
import { trackAnalyticsEvent } from '@/lib/analytics-contract'
import { clientLog } from '@/lib/client-log'
import {
  createGameSessionRecorder,
  type GameSessionEndReason,
  type GameSessionRecorder,
} from '@/lib/game-session-record'
import {
  decideGameReconcile,
  decideLoadedGameSync,
  type OpenGameSessionRecord,
} from '@/lib/game-session-reconcile'
import {
  canToggleGamePause,
  initialGameSessionState,
  isGameLoaded,
  reduceGameSession,
  type GameSessionAction,
  type GameSessionState,
} from '@/lib/game-session-state'
import type { VRDevice } from '@/types/models'

/** How long the headset has to confirm a load, or an unload. */
export const GAME_LOAD_ACK_TIMEOUT_MS = 20_000
export const GAME_END_ACK_TIMEOUT_MS = 10_000
/** How long the headset has to confirm a pause or resume. */
export const GAME_PAUSE_ACK_TIMEOUT_MS = 10_000
/**
 * How long a dropped connection (the console's or the headset's) may take to
 * rejoin before the headset counts as lost.
 */
export const GAME_REATTACH_WAIT_MS = 15_000

const LOAD_FAILED_ANALYTICS_REASON = {
  busy: 'busy',
  unknownGame: 'unknown_game',
  roomNotUsable: 'room_not_usable',
} as const satisfies Record<GameLoadFailedReason, string>

// Every problem needs an entry: the type check fails when one is added.
const ROOM_PROBLEM_ANALYTICS = {
  noRoomAccess: 'no_room_access',
  roomLoadFailed: 'room_load_failed',
  noScan: 'no_scan',
  outsideScannedRoom: 'outside_scanned_room',
  noClearFloor: 'no_clear_floor',
} as const satisfies Record<GameRoomProblem, string>

export type GameLoadRequest = {
  /** The catalog id; the Game Session links to it. */
  gameId: string
  /** The **Game ID** the headset loads by. */
  gameKey: string
  /** Shown while the game is loaded, whatever the catalog does meanwhile. */
  gameTitle: string
  language: string
}

/**
 * Loads and unloads a **Game** on the headset and saves each load as a
 * **Game Session**: opened on `onGameLoadAck`, one **Game Run** per
 * `onRoundEnd`, closed on `onGameEndAck` (`STOPPED`), headset loss
 * (`INTERRUPTED`) or the headset's own inactivity unload, a headset-sent
 * `onGameEnd` (`TIMED_OUT`). The physio loads, pauses and unloads; the
 * headset runs the game. Pause is a toggle on the wire (`onGamePause`), and
 * each `onGamePauseAck` flips what the console shows.
 *
 * Whenever the headset joins the room the console asks what it has loaded
 * (`onGameStateRequest`). The answer is the truth: a session this page holds
 * carries on or ends, and with none, the sessions the database still holds
 * open on the headset are picked back up (a reload mid-game) or closed.
 */
export function useGameSession(
  device: VRDevice | null | undefined,
  patientId: string,
) {
  const orpc = useORPC()
  const queryClient = getQueryClient()
  const { mutateAsync: startGame } = useStartGameSession()
  const { mutateAsync: recordGameRun } = useRecordGameRun()
  const { mutateAsync: endGame } = useEndGameSession()

  const [state, setState] = useState<GameSessionState>(initialGameSessionState)
  const stateRef = useRef(state)
  const pendingGameIdRef = useRef<string | null>(null)
  const loadTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const endTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const reattachTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pauseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // The open Game Session's id, so a late answer about an earlier one is
  // recognised.
  const sessionIdRef = useRef<string | null>(null)
  // An `onGameEnd` we sent for a game with no live session (a load that
  // timed out, a refused start, a closed session) is still unanswered. The
  // wire carries no correlation id, so the rule is: until that end is acked,
  // a `LoadAck` can only be the late one from the abandoned load and is
  // ignored, and the ack itself is swallowed. A headset that never answers
  // keeps later loads timing out (each resends the end) until it does or
  // leaves the room.
  const orphanEndPendingRef = useRef(false)
  // Comparing the headset's state with the open sessions on the server; a
  // load waits until that is settled.
  const reconcilingRef = useRef(false)
  const deviceRef = useRef(device)
  deviceRef.current = device
  const orpcRef = useRef(orpc)
  orpcRef.current = orpc

  const apply = useCallback((action: GameSessionAction) => {
    const next = reduceGameSession(stateRef.current, action)
    stateRef.current = next
    setState(next)
  }, [])

  const clearTimers = () => {
    if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current)
    if (endTimeoutRef.current) clearTimeout(endTimeoutRef.current)
    if (reattachTimeoutRef.current) clearTimeout(reattachTimeoutRef.current)
    if (pauseTimeoutRef.current) clearTimeout(pauseTimeoutRef.current)
    loadTimeoutRef.current = null
    endTimeoutRef.current = null
    reattachTimeoutRef.current = null
    pauseTimeoutRef.current = null
  }

  // The recorder outlives renders; it reaches the latest mutations through
  // this ref.
  const latest = useRef({ startGame, recordGameRun, endGame })
  latest.current = { startGame, recordGameRun, endGame }

  const [recorder] = useState<GameSessionRecorder>(() =>
    createGameSessionRecorder({
      start: (input) =>
        latest.current.startGame({
          ...input,
          patientId: patientIdRef.current,
          roomCode: deviceRef.current?.data.deviceId ?? undefined,
        }),
      recordRun: (input) => latest.current.recordGameRun(input),
      end: (input) => latest.current.endGame(input),
      onForbidden: (sessionId) => forbiddenRef.current(sessionId),
      onSettled: () => settledRef.current(),
      onError: (error) => console.error('Game session save failed', error),
    }),
  )
  const patientIdRef = useRef(patientId)
  patientIdRef.current = patientId
  const forbiddenRef = useRef<(sessionId: string) => void>(() => {})
  const settledRef = useRef<() => void>(() => {})

  settledRef.current = () => {
    void queryClient.invalidateQueries({
      queryKey: orpc.patientSession.list.key({
        input: { patientId: patientIdRef.current },
      }),
    })
  }

  // The server refused the start: tell the physio and take the game off the
  // headset. Nothing was saved, so the later end ack has nothing to close.
  forbiddenRef.current = (sessionId) => {
    notify.error({ key: 'game.forbidden', ns: 'patient-dashboard' })
    // A late refusal for an earlier session must not clobber a new load.
    if (sessionId !== sessionIdRef.current) return
    sessionIdRef.current = null
    clearTimers()
    recorder.end('STOPPED')
    if (stateRef.current.status !== 'idle') sendOrphanEnd(deviceRef.current)
    apply({ type: 'ended' })
  }

  /** Asks the headset to unload a game that has no session to close. */
  function sendOrphanEnd(target: VRDevice | null | undefined) {
    if (!target) return
    orphanEndPendingRef.current = true
    target.events.game.End()
  }

  /** The session is over: save it and go back to idle. */
  const finish = (reason: GameSessionEndReason) => {
    clearTimers()
    sessionIdRef.current = null
    recorder.end(reason)
    pendingGameIdRef.current = null
    apply({ type: 'ended' })
  }

  const socket = device?.socket
  useEffect(() => {
    if (!socket) return

    const unsubscribeGame = subscribe(socket, GAME_EVENT, {
      LoadAck: () => {
        const { status } = stateRef.current
        // The answer to an abandoned load (see `orphanEndPendingRef`).
        if (orphanEndPendingRef.current) return
        if (status === 'idle') {
          // A late ack for a load we gave up on: take the game off the
          // headset and save nothing.
          sendOrphanEnd(deviceRef.current)
          return
        }
        if (status !== 'loading' && status !== 'unloading') return
        const gameId = pendingGameIdRef.current
        if (!gameId || recorder.isOpen()) return
        if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current)
        sessionIdRef.current = recorder.open(gameId)
        apply({ type: 'loadAck' })
      },
      RoundStart: (raw: unknown) => {
        const payload = parseGameRunStartPayload(raw)
        if (!payload) return
        apply({ type: 'runStarted', runNumber: payload.runNumber })
      },
      RoundEnd: (raw: unknown) => {
        const run = parseGameRunEndPayload(raw)
        if (!run) return
        if (!isGameLoaded(stateRef.current.status)) return
        recorder.recordRun(run)
        apply({ type: 'runEnded', run })
      },
      // Only the answer to our unload closes the session; a late ack must
      // never end a new load.
      EndAck: () => {
        if (stateRef.current.status !== 'unloading') {
          orphanEndPendingRef.current = false
          return
        }
        // The headset answers one end at a time: this ack also settles any
        // earlier orphan end.
        orphanEndPendingRef.current = false
        finish('STOPPED')
      },
      // The headset refused the load: nothing opened, say why at once.
      LoadFailed: (raw: unknown) => {
        const payload = parseGameLoadFailedPayload(raw)
        if (!payload) {
          // A headset build ahead of this console's parser: the refusal is
          // dropped, so record what arrived.
          clientLog.warn('console.game.load_failed.unparsed', {
            payload: typeof raw === 'string' ? raw : JSON.stringify(raw),
          })
          return
        }
        clientLog.warn('console.game.load.refused', {
          gameKey: stateRef.current.gameKey,
          reason: payload.reason,
          problem: payload.problem ?? null,
          // A refusal outside a load is the answer to one we gave up on.
          consoleStatus: stateRef.current.status,
        })
        if (stateRef.current.status !== 'loading') return
        const gameKey = stateRef.current.gameKey
        pendingGameIdRef.current = null
        clearTimers()
        apply({ type: 'ended' })
        // A room refusal names what is missing when the headset says so.
        notify.error({
          key:
            payload.reason === 'roomNotUsable' && payload.problem
              ? `game.loadRefused.room.${payload.problem}`
              : `game.loadRefused.${payload.reason}`,
          ns: 'patient-dashboard',
        })
        if (gameKey) {
          trackAnalyticsEvent('game_load_failed', {
            game_id: gameKey,
            reason: LOAD_FAILED_ANALYTICS_REASON[payload.reason],
            room_problem: payload.problem
              ? ROOM_PROBLEM_ANALYTICS[payload.problem]
              : null,
          })
        }
      },
      // Headset → console: it unloaded the game because the patient was
      // inactive, sending any run in progress first. No answer is expected.
      // Crossing our own unload, it still closes the session; the end ack
      // that follows finds nothing to close.
      End: () => {
        if (!isGameLoaded(stateRef.current.status)) return
        finish('TIMED_OUT')
        notify.info({ key: 'game.timedOut', ns: 'patient-dashboard' })
      },
      State: (raw: unknown) => {
        const payload = parseGameStatePayload(raw)
        if (payload) void onHeadsetState(payload)
      },
      PauseAck: () => {
        if (!isGameLoaded(stateRef.current.status)) return
        if (pauseTimeoutRef.current) clearTimeout(pauseTimeoutRef.current)
        pauseTimeoutRef.current = null
        apply({ type: 'pauseAck' })
      },
    })

    const lost = () => handleHeadsetLost()
    // `memberLeft` says the headset itself left, so whatever we asked of it
    // is moot. The reattach wait running out proves nothing about an end that
    // may still be outstanding, so it leaves the flag alone. A loaded game
    // keeps running on a headset that drops for a moment, so the session
    // waits for it to rejoin. Before the load is confirmed nothing was saved,
    // so that fails at once.
    const onMemberLeft = () => {
      orphanEndPendingRef.current = false
      const { status } = stateRef.current
      if (status === 'idle') return
      if (status === 'loading') {
        handleHeadsetLost()
        return
      }
      apply({ type: 'reconnecting' })
      if (reattachTimeoutRef.current) clearTimeout(reattachTimeoutRef.current)
      reattachTimeoutRef.current = setTimeout(lost, GAME_REATTACH_WAIT_MS)
    }
    // A dropped console socket is not a lost headset: the game keeps running
    // on it. Keep the session open for a bounded wait; the room completing
    // again means the headset is still there.
    const onDisconnect = () => {
      if (stateRef.current.status === 'idle') return
      apply({ type: 'reconnecting' })
      if (reattachTimeoutRef.current) clearTimeout(reattachTimeoutRef.current)
      reattachTimeoutRef.current = setTimeout(lost, GAME_REATTACH_WAIT_MS)
    }
    const onRoomComplete = () => {
      if (reattachTimeoutRef.current) clearTimeout(reattachTimeoutRef.current)
      reattachTimeoutRef.current = null
      apply({ type: 'reconnected' })
      // The end ack may have been lost with the connection: ask again.
      if (stateRef.current.status === 'unloading') resendEnd()
      requestHeadsetState()
    }
    const unsubscribeRoom = subscribe(socket, ROOM_EVENT, {
      MemberLeft: onMemberLeft,
      RoomComplete: onRoomComplete,
    })
    socket.on('disconnect', onDisconnect)
    // The connection outlives the page, so the room may already be complete:
    // ask now, for a game an earlier page left running.
    if (socket.connected) requestHeadsetState()

    return () => {
      unsubscribeGame()
      unsubscribeRoom()
      socket.off('disconnect', onDisconnect)
      // A different socket means a different device, which the effect below
      // already treats as a lost headset; the wait must not outlive it.
      if (reattachTimeoutRef.current) clearTimeout(reattachTimeoutRef.current)
      reattachTimeoutRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket])

  // The headset choice can vanish mid-game (the restore effect, the device
  // registry), bypassing the UI lock. That is a lost headset: say goodbye if
  // the old one is still reachable, and end the session.
  const previousDeviceRef = useRef(device)
  useEffect(() => {
    const previous = previousDeviceRef.current
    previousDeviceRef.current = device
    if (!previous || previous === device) return
    if (stateRef.current.status === 'idle') return
    if (device && device.data.id === previous.data.id) return
    if (previous.socket.connected) previous.events.game.End()
    handleHeadsetLost()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [device])

  function requestHeadsetState() {
    deviceRef.current?.events.game.StateRequest()
  }

  /**
   * The headset said what it has loaded. With a session open here, carry on
   * if it is the same game, otherwise the session is over. With none, compare
   * it with the sessions the server still holds open on this headset.
   */
  async function onHeadsetState(headset: GameStatePayload) {
    const { status, gameKey } = stateRef.current
    if (status === 'loaded') {
      const sync = decideLoadedGameSync(gameKey, headset)
      if (sync.kind === 'sync') {
        sync.runs.forEach((run) => recorder.recordRun(run))
        apply({
          type: 'headsetSynced',
          currentRunNumber: sync.currentRunNumber,
          runs: sync.runs,
          paused: sync.paused,
        })
        return
      }
      if (sync.unloadHeadset) sendOrphanEnd(deviceRef.current)
      finish('INTERRUPTED')
      notify.error({ key: 'game.interrupted', ns: 'patient-dashboard' })
      return
    }
    // A load or an unload in flight settles through its own ack.
    if (status !== 'idle' || reconcilingRef.current) return
    const deviceId = deviceRef.current?.data.deviceId
    if (!deviceId) return

    reconcilingRef.current = true
    try {
      const open = await orpcRef.current.patientSession.openGameSessions.call({
        deviceId,
      })
      // The page may have moved on while we asked.
      if (stateRef.current.status !== 'idle') return
      const decision = decideGameReconcile(
        headset,
        open.flatMap(toOpenGameSessionRecord),
        patientIdRef.current,
      )
      recorder.closeStale(decision.close)
      if (decision.unloadHeadset) sendOrphanEnd(deviceRef.current)
      const resume = decision.resume
      if (!resume || !recorder.adopt(resume.session.id)) return
      sessionIdRef.current = resume.session.id
      apply({
        type: 'resumed',
        gameKey: resume.session.gameKey,
        gameTitle: resume.session.gameTitle,
        sessionStartedAt: resume.session.startedAt,
        currentRunNumber: resume.currentRunNumber,
        runs: resume.runs,
        paused: resume.paused,
      })
      resume.missedRuns.forEach((run) => recorder.recordRun(run))
    } catch (error) {
      console.error('Game session check failed', error)
    } finally {
      reconcilingRef.current = false
    }
  }

  /** The headset is gone: end the session, and say which failure it was. */
  function handleHeadsetLost() {
    const { status } = stateRef.current
    if (status === 'idle') return
    finish('INTERRUPTED')
    // Nothing was saved when it left before the load was confirmed.
    notify.error({
      key: status === 'loading' ? 'game.loadLost' : 'game.interrupted',
      ns: 'patient-dashboard',
    })
  }

  // Unmounting covers every way off the page, including navigation the
  // navigation guard doesn't see: take the game off the headset and save
  // what it reported.
  useEffect(
    () => () => {
      clearTimers()
      if (stateRef.current.status !== 'idle') {
        deviceRef.current?.events.game.End()
      }
      recorder.end('INTERRUPTED')
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  const load = (request: GameLoadRequest): boolean => {
    const target = deviceRef.current
    if (!target || stateRef.current.status !== 'idle') return false
    if (reconcilingRef.current) return false
    pendingGameIdRef.current = request.gameId
    apply({
      type: 'loadSent',
      gameKey: request.gameKey,
      gameTitle: request.gameTitle,
    })
    target.events.game.Load({
      game: request.gameKey,
      language: request.language,
    })
    loadTimeoutRef.current = setTimeout(() => {
      if (stateRef.current.status !== 'loading') return
      pendingGameIdRef.current = null
      clearTimers()
      apply({ type: 'ended' })
      // The ack may only have been lost: if the game did load it keeps
      // running with no session, so take it off the headset.
      sendOrphanEnd(deviceRef.current)
      notify.error({ key: 'game.loadTimeout', ns: 'patient-dashboard' })
    }, GAME_LOAD_ACK_TIMEOUT_MS)
    return true
  }

  const armEndTimeout = () => {
    if (endTimeoutRef.current) clearTimeout(endTimeoutRef.current)
    // Stay unloading until the ack: the session closes on it, after any
    // cut-short run. A silent headset is shown as such, not guessed at.
    endTimeoutRef.current = setTimeout(() => {
      apply({ type: 'unloadTimedOut' })
    }, GAME_END_ACK_TIMEOUT_MS)
  }

  function resendEnd() {
    deviceRef.current?.events.game.End()
    armEndTimeout()
  }

  const unload = () => {
    const target = deviceRef.current
    const { status } = stateRef.current
    if (!target || status === 'idle') return
    if (status === 'unloading' && !stateRef.current.unresponsive) return
    apply({ type: 'unloadSent' })
    target.events.game.End()
    if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current)
    armEndTimeout()
  }

  /**
   * Pauses a running game, or resumes a paused one. The wire is a toggle, so
   * one request at a time; the badge changes only when the headset acks.
   */
  const togglePause = () => {
    const target = deviceRef.current
    if (!target || !canToggleGamePause(stateRef.current)) return
    apply({ type: 'pauseSent' })
    target.events.game.Pause()
    if (pauseTimeoutRef.current) clearTimeout(pauseTimeoutRef.current)
    pauseTimeoutRef.current = setTimeout(() => {
      pauseTimeoutRef.current = null
      if (!stateRef.current.pausePending) return
      apply({ type: 'pauseTimedOut' })
      notify.error({ key: 'game.pauseNoAnswer', ns: 'patient-dashboard' })
    }, GAME_PAUSE_ACK_TIMEOUT_MS)
  }

  /**
   * The headset never answered the unload: close the session as interrupted.
   * The session is closed for good here, so a cut-short run the headset
   * reports afterwards is dropped (no session is open to take it) and the
   * server would refuse it anyway.
   */
  const closeSession = () => {
    if (stateRef.current.status === 'idle') return
    // Ask once more on the way out, in case it is only slow.
    sendOrphanEnd(deviceRef.current)
    finish('INTERRUPTED')
  }

  return { state, load, unload, togglePause, closeSession }
}

type OpenGameSessionResponse = {
  id: string
  patientId: string
  sessionGame: {
    gameId: string | null
    gameKey: string
    gameTitle: string
    startedAt: Date | string
    runs: { runNumber: number }[]
  } | null
}

function toOpenGameSessionRecord(
  session: OpenGameSessionResponse,
): OpenGameSessionRecord[] {
  const game = session.sessionGame
  if (!game) return []
  return [
    {
      id: session.id,
      patientId: session.patientId,
      gameId: game.gameId,
      gameKey: game.gameKey,
      gameTitle: game.gameTitle,
      startedAt: new Date(game.startedAt).getTime(),
      savedRunNumbers: game.runs.map((run) => run.runNumber),
    },
  ]
}
