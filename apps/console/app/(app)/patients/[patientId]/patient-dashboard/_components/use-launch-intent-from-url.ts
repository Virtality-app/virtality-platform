'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import i18next from '@/i18n/i18next'
import { notify } from '@/lib/notify'
import type { DashboardMode, VRDevice } from '@/types/models'
import {
  AUTO_LAUNCH_TIMEOUT_MS,
  autoLaunchClockRunning,
  parseLaunchIntent,
  resolveAutoLaunchGaveUpMessage,
  resolveAutoLaunchStep,
  resolveGameAutoLaunchGaveUpMessage,
  resolveGameAutoLaunchStep,
  GAME_AUTO_LAUNCH_NO_GAME,
  GAME_AUTO_LAUNCH_UNAVAILABLE,
  type AutoLaunchGate,
  type GameAutoLaunchGate,
} from '@/lib/patient-dashboard-auto-launch'

type LaunchIntentDeps = {
  gate: AutoLaunchGate
  selectedDevice: VRDevice | null
  consoleConnected: boolean
  /** Manual-Start error for the current gate, used when giving up. */
  launchError: string | null
  connect: () => Promise<void>
  programStart: () => unknown
  setInQuickStart: (open: boolean) => void
  setSelectedMode: (mode: DashboardMode) => void
  /** Games: the gate for `?launch=1&mode=games&game=<id>`, and how to act on it. */
  game?: {
    /** The gate for the Game the URL asked for (its catalog id). */
    buildGate: (gameId: string) => GameAutoLaunchGate
    selectGame: (gameId: string) => void
    loadGame: () => unknown
  }
}

/**
 * Honours `?launch=1` / `?quickstart=1` (and `&mode=games&game=<id>`) set by
 * the home dashboard's Session Picker: opens Quick Start, connects the remembered headset, and presses
 * Start on the clinician's behalf the first moment the manual-Start gate
 * opens. The params are dropped on arrival so a refresh never re-fires, and
 * an armed launch gives up (with the reason) after a bounded wait.
 */
export function useLaunchIntentFromUrl({
  gate,
  selectedDevice,
  consoleConnected,
  launchError,
  connect,
  programStart,
  setInQuickStart,
  setSelectedMode,
  game,
}: LaunchIntentDeps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const intent = parseLaunchIntent(searchParams)

  const [armed, setArmed] = useState(false)
  // Set when the launch is a Game's: its catalog id.
  const [armedGameId, setArmedGameId] = useState<string | null>(null)
  const gameRef = useRef(game)
  gameRef.current = game
  const gateRef = useRef(gate)
  gateRef.current = gate
  const launchErrorRef = useRef(launchError)
  launchErrorRef.current = launchError

  // Arm once, then strip the params.
  useEffect(() => {
    if (!intent.launch && !intent.quickStart) return
    if (intent.quickStart) setInQuickStart(true)
    if (
      intent.launch &&
      intent.gamesMode &&
      !(intent.gameId && gameRef.current)
    ) {
      // Games mode without a game: say so, and never fall through to a program.
      setSelectedMode('game')
      notify.error(i18next.t(GAME_AUTO_LAUNCH_NO_GAME))
    } else if (intent.launch && intent.gameId && gameRef.current) {
      setSelectedMode('game')
      gameRef.current.selectGame(intent.gameId)
      setArmedGameId(intent.gameId)
      setArmed(true)
    } else if (intent.launch) {
      // The picker chose exercises, so treatment runs in Exercise Mode.
      setSelectedMode('main')
      setArmed(true)
    }
    router.replace(pathname)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    intent.launch,
    intent.quickStart,
    intent.gameId,
    intent.gamesMode,
    pathname,
  ])

  // Bring the remembered headset online the way the Device popover does:
  // room code first, then connect. Failures surface in the connection badge
  // and the timeout below gives up.
  useEffect(() => {
    if (!armed || !selectedDevice || consoleConnected) return
    const deviceId = selectedDevice.data.deviceId
    if (!deviceId) return
    selectedDevice.mutations.setDeviceRoomCode(deviceId)
    void connect().catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [armed, selectedDevice, consoleConnected])

  // Launch, keep waiting, or stand down.
  useEffect(() => {
    if (!armed) return
    if (armedGameId != null) {
      if (!game) return
      const step = resolveGameAutoLaunchStep(game.buildGate(armedGameId))
      if (step === 'wait') return
      setArmed(false)
      setArmedGameId(null)
      if (step === 'launch') game.loadGame()
      if (step === 'unavailable') {
        notify.error(i18next.t(GAME_AUTO_LAUNCH_UNAVAILABLE))
      }
      return
    }
    const step = resolveAutoLaunchStep(gate)
    if (step === 'wait') return
    setArmed(false)
    if (step === 'launch') programStart()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [armed, armedGameId, gate, game?.buildGate])

  // Give up after a bounded wait; the clock pauses while Quick Start is open.
  const clockRunning =
    armed && (armedGameId != null || autoLaunchClockRunning(gate))
  useEffect(() => {
    if (!clockRunning) return
    const timer = setTimeout(() => {
      const forGame = armedGameId != null
      setArmed(false)
      setArmedGameId(null)
      notify.error(
        forGame
          ? resolveGameAutoLaunchGaveUpMessage(launchErrorRef.current)
          : resolveAutoLaunchGaveUpMessage(
              gateRef.current,
              launchErrorRef.current,
            ),
      )
    }, AUTO_LAUNCH_TIMEOUT_MS)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clockRunning])

  return { autoLaunchArmed: armed }
}
