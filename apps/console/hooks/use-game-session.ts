'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  GAME_EVENT,
  ROOM_EVENT,
  parseGameRunEndPayload,
  parseGameRunStartPayload,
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
import {
  createGameSessionRecorder,
  type GameSessionRecorder,
} from '@/lib/game-session-record'
import {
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

export type GameLoadRequest = {
  /** The catalog id; the Game Session links to it. */
  gameId: string
  /** The **Game ID** the headset loads by. */
  gameKey: string
  language: string
}

/**
 * Loads and unloads a **Game** on the headset and saves each load as a
 * **Game Session**: opened on `onGameLoadAck`, one **Game Run** per
 * `onRoundEnd`, closed on `onGameEndAck` (`STOPPED`) or headset loss
 * (`INTERRUPTED`). The physio only loads and unloads; the headset runs the
 * game.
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
  const deviceRef = useRef(device)
  deviceRef.current = device

  const apply = useCallback((action: GameSessionAction) => {
    const next = reduceGameSession(stateRef.current, action)
    stateRef.current = next
    setState(next)
  }, [])

  const clearTimers = () => {
    if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current)
    if (endTimeoutRef.current) clearTimeout(endTimeoutRef.current)
    loadTimeoutRef.current = null
    endTimeoutRef.current = null
  }

  // The recorder outlives renders; it reaches the latest mutations through
  // this ref.
  const latest = useRef({ startGame, recordGameRun, endGame })
  latest.current = { startGame, recordGameRun, endGame }

  const [recorder] = useState<GameSessionRecorder>(() =>
    createGameSessionRecorder({
      start: (input) =>
        latest.current.startGame({ ...input, patientId: patientIdRef.current }),
      recordRun: (input) => latest.current.recordGameRun(input),
      end: (input) => latest.current.endGame(input),
      onForbidden: () => forbiddenRef.current(),
      onSettled: () => settledRef.current(),
      onError: (error) => console.error('Game session save failed', error),
    }),
  )
  const patientIdRef = useRef(patientId)
  patientIdRef.current = patientId
  const forbiddenRef = useRef<() => void>(() => {})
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
  forbiddenRef.current = () => {
    notify.error({ key: 'game.forbidden', ns: 'patient-dashboard' })
    clearTimers()
    recorder.end('STOPPED')
    if (stateRef.current.status !== 'idle') deviceRef.current?.events.game.End()
    apply({ type: 'ended' })
  }

  /** The session is over: save it and go back to idle. */
  const finish = (reason: 'STOPPED' | 'INTERRUPTED') => {
    clearTimers()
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
        if (status !== 'loading' && status !== 'unloading') return
        const gameId = pendingGameIdRef.current
        if (!gameId || recorder.isOpen()) return
        if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current)
        recorder.open(gameId)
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
      EndAck: () => {
        if (stateRef.current.status === 'idle') return
        finish('STOPPED')
      },
    })

    const lost = () => {
      if (stateRef.current.status === 'idle') return
      finish('INTERRUPTED')
      notify.error({ key: 'game.interrupted', ns: 'patient-dashboard' })
    }
    const unsubscribeRoom = subscribe(socket, ROOM_EVENT, { MemberLeft: lost })
    socket.on('disconnect', lost)

    return () => {
      unsubscribeGame()
      unsubscribeRoom()
      socket.off('disconnect', lost)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket])

  // Leaving the page drops the socket: save what the headset reported.
  useEffect(
    () => () => {
      clearTimers()
      recorder.end('INTERRUPTED')
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  const load = (request: GameLoadRequest): boolean => {
    const target = deviceRef.current
    if (!target || stateRef.current.status !== 'idle') return false
    pendingGameIdRef.current = request.gameId
    apply({ type: 'loadSent', gameKey: request.gameKey })
    target.events.game.Load({
      game: request.gameKey,
      language: request.language,
    })
    loadTimeoutRef.current = setTimeout(() => {
      if (stateRef.current.status !== 'loading') return
      pendingGameIdRef.current = null
      apply({ type: 'ended' })
      notify.error({ key: 'game.loadTimeout', ns: 'patient-dashboard' })
    }, GAME_LOAD_ACK_TIMEOUT_MS)
    return true
  }

  const unload = () => {
    const target = deviceRef.current
    const { status } = stateRef.current
    if (!target || (status !== 'loading' && status !== 'loaded')) return
    apply({ type: 'unloadSent' })
    target.events.game.End()
    if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current)
    // A headset that never acks must not leave the dashboard stuck.
    endTimeoutRef.current = setTimeout(() => {
      if (stateRef.current.status === 'unloading') finish('STOPPED')
    }, GAME_END_ACK_TIMEOUT_MS)
  }

  return { state, load, unload }
}
