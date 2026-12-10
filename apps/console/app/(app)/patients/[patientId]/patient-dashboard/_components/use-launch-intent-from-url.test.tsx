import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useLaunchIntentFromUrl } from './use-launch-intent-from-url'
import {
  AUTO_LAUNCH_TIMEOUT_MS,
  type AutoLaunchGate,
  type GameAutoLaunchGate,
} from '@/lib/patient-dashboard-auto-launch'
import type { VRDevice } from '@/types/models'

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  search: new URLSearchParams(),
  notifyError: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mocks.replace }),
  usePathname: () => '/patients/p1/patient-dashboard',
  useSearchParams: () => mocks.search,
}))
vi.mock('@/lib/notify', () => ({ notify: { error: mocks.notifyError } }))

const readyGate: AutoLaunchGate = {
  selectedMode: 'main',
  inQuickStart: false,
  exerciseCount: 3,
  treatmentLaunchReady: true,
  missingSettings: false,
  programState: 'ready',
}

function makeDevice(): VRDevice {
  return {
    data: { id: 'device', deviceId: 'headset' },
    mutations: { setDeviceRoomCode: vi.fn(), clearDeviceRoomCode: vi.fn() },
  } as unknown as VRDevice
}

function setup(gate: AutoLaunchGate, connected = false) {
  const deps = {
    selectedDevice: makeDevice(),
    connect: vi.fn().mockResolvedValue(undefined),
    programStart: vi.fn(),
    setInQuickStart: vi.fn(),
    setSelectedMode: vi.fn(),
  }
  const hook = renderHook(
    (props: { gate: AutoLaunchGate; consoleConnected: boolean }) =>
      useLaunchIntentFromUrl({
        ...deps,
        gate: props.gate,
        consoleConnected: props.consoleConnected,
        launchError: props.gate.treatmentLaunchReady
          ? null
          : 'Waiting for the VR headset to connect.',
      }),
    { initialProps: { gate, consoleConnected: connected } },
  )
  return { ...deps, ...hook }
}

describe('useLaunchIntentFromUrl', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    mocks.search = new URLSearchParams('launch=1')
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
    vi.useRealTimers()
  })

  it('does nothing without a launch intent', () => {
    mocks.search = new URLSearchParams()
    const { connect, programStart, result } = setup(readyGate)

    expect(result.current.autoLaunchArmed).toBe(false)
    expect(connect).not.toHaveBeenCalled()
    expect(programStart).not.toHaveBeenCalled()
    expect(mocks.replace).not.toHaveBeenCalled()
  })

  it('arms once, strips the params, forces Exercise Mode and connects with the room code', () => {
    const waiting = { ...readyGate, treatmentLaunchReady: false }
    const { connect, selectedDevice, setSelectedMode, result } = setup(waiting)

    expect(result.current.autoLaunchArmed).toBe(true)
    expect(mocks.replace).toHaveBeenCalledWith('/patients/p1/patient-dashboard')
    expect(setSelectedMode).toHaveBeenCalledWith('main')
    expect(selectedDevice.mutations.setDeviceRoomCode).toHaveBeenCalledWith(
      'headset',
    )
    expect(connect).toHaveBeenCalledTimes(1)
  })

  it('opens Quick Start when asked and launches once the dialog closes with exercises', () => {
    mocks.search = new URLSearchParams('launch=1&quickstart=1')
    const inDialog = { ...readyGate, inQuickStart: true, exerciseCount: 0 }
    const { programStart, setInQuickStart, rerender, result } = setup(
      inDialog,
      true,
    )

    expect(setInQuickStart).toHaveBeenCalledWith(true)
    expect(programStart).not.toHaveBeenCalled()

    // The clock must not run out while the clinician is in the dialog.
    act(() => vi.advanceTimersByTime(AUTO_LAUNCH_TIMEOUT_MS * 2))
    expect(result.current.autoLaunchArmed).toBe(true)

    rerender({ gate: readyGate, consoleConnected: true })
    expect(programStart).toHaveBeenCalledTimes(1)
    expect(result.current.autoLaunchArmed).toBe(false)
  })

  it('launches as soon as the headset becomes ready, exactly once', () => {
    const waiting = { ...readyGate, treatmentLaunchReady: false }
    const { programStart, rerender, result } = setup(waiting)

    rerender({ gate: readyGate, consoleConnected: true })
    rerender({ gate: readyGate, consoleConnected: true })

    expect(programStart).toHaveBeenCalledTimes(1)
    expect(result.current.autoLaunchArmed).toBe(false)
  })

  it('stands down when the clinician starts something themselves', () => {
    const waiting = { ...readyGate, treatmentLaunchReady: false }
    const { programStart, rerender, result } = setup(waiting)

    rerender({
      gate: { ...waiting, programState: 'launching' },
      consoleConnected: true,
    })

    expect(programStart).not.toHaveBeenCalled()
    expect(result.current.autoLaunchArmed).toBe(false)
  })

  it('gives up with the reason after the bounded wait', () => {
    const waiting = { ...readyGate, treatmentLaunchReady: false }
    const { programStart, result } = setup(waiting, true)

    act(() => vi.advanceTimersByTime(AUTO_LAUNCH_TIMEOUT_MS))

    expect(programStart).not.toHaveBeenCalled()
    expect(result.current.autoLaunchArmed).toBe(false)
    expect(mocks.notifyError).toHaveBeenCalledWith(
      'Waiting for the VR headset to connect.',
    )
  })

  it('names the missing program when that is what blocked it', () => {
    const { result } = setup({ ...readyGate, exerciseCount: 0 }, true)

    act(() => vi.advanceTimersByTime(AUTO_LAUNCH_TIMEOUT_MS))

    expect(result.current.autoLaunchArmed).toBe(false)
    expect(mocks.notifyError).toHaveBeenCalledWith(
      'Auto-launch cancelled: no program selected.',
    )
  })

  describe('Games launch', () => {
    const readyGame: GameAutoLaunchGate = {
      selectedMode: 'game',
      programState: 'ready',
      gamesLoaded: true,
      gameExists: true,
      gameSelected: true,
      gameIdle: true,
      launchReady: true,
    }

    function setupGame(gameGate: GameAutoLaunchGate, connected = false) {
      const game = {
        buildGate: vi.fn(() => gameGate),
        selectGame: vi.fn(),
        loadGame: vi.fn(),
      }
      const deps = {
        selectedDevice: makeDevice(),
        connect: vi.fn().mockResolvedValue(undefined),
        programStart: vi.fn(),
        setInQuickStart: vi.fn(),
        setSelectedMode: vi.fn(),
        game,
      }
      const hook = renderHook(
        (props: { gate: GameAutoLaunchGate; consoleConnected: boolean }) =>
          useLaunchIntentFromUrl({
            ...deps,
            game: { ...game, buildGate: () => props.gate },
            gate: readyGate,
            consoleConnected: props.consoleConnected,
            launchError: 'Waiting for the VR headset to connect.',
          }),
        { initialProps: { gate: gameGate, consoleConnected: connected } },
      )
      return { ...deps, ...hook }
    }

    beforeEach(() => {
      mocks.search = new URLSearchParams('launch=1&mode=games&game=g1')
    })

    it('switches to Games mode, selects the game, drops the params and connects', () => {
      const waiting = { ...readyGame, launchReady: false }
      const { setSelectedMode, game, connect, result } = setupGame(waiting)

      expect(setSelectedMode).toHaveBeenCalledWith('game')
      expect(game.selectGame).toHaveBeenCalledWith('g1')
      expect(mocks.replace).toHaveBeenCalledWith(
        '/patients/p1/patient-dashboard',
      )
      expect(connect).toHaveBeenCalledTimes(1)
      expect(result.current.autoLaunchArmed).toBe(true)
    })

    it('loads the game, not a program, the first moment the gate opens', () => {
      const waiting = { ...readyGame, launchReady: false }
      const { game, programStart, rerender, result } = setupGame(waiting)

      rerender({ gate: readyGame, consoleConnected: true })
      rerender({ gate: readyGame, consoleConnected: true })

      expect(game.loadGame).toHaveBeenCalledTimes(1)
      expect(programStart).not.toHaveBeenCalled()
      expect(result.current.autoLaunchArmed).toBe(false)
    })

    it('stands down when the clinician has already loaded something', () => {
      const waiting = { ...readyGame, launchReady: false }
      const { game, rerender, result } = setupGame(waiting)

      rerender({
        gate: { ...waiting, gameIdle: false },
        consoleConnected: true,
      })

      expect(game.loadGame).not.toHaveBeenCalled()
      expect(result.current.autoLaunchArmed).toBe(false)
    })

    it('tells the clinician when the game is not published', () => {
      const { game, result } = setupGame({ ...readyGame, gameExists: false })

      expect(game.loadGame).not.toHaveBeenCalled()
      expect(result.current.autoLaunchArmed).toBe(false)
      expect(mocks.notifyError).toHaveBeenCalledTimes(1)
    })

    it('stands down with a reason when Games mode has no game, and never starts a program', () => {
      mocks.search = new URLSearchParams('launch=1&mode=games')
      const { setSelectedMode, programStart, game, result } = setupGame({
        ...readyGame,
        launchReady: false,
      })

      expect(setSelectedMode).toHaveBeenCalledWith('game')
      expect(setSelectedMode).not.toHaveBeenCalledWith('main')
      expect(mocks.notifyError).toHaveBeenCalledTimes(1)
      expect(result.current.autoLaunchArmed).toBe(false)
      expect(programStart).not.toHaveBeenCalled()
      expect(game.loadGame).not.toHaveBeenCalled()
      expect(mocks.replace).toHaveBeenCalledWith(
        '/patients/p1/patient-dashboard',
      )
    })

    it('gives up with the reason after the bounded wait', () => {
      const { game, result } = setupGame(
        { ...readyGame, launchReady: false },
        true,
      )

      act(() => vi.advanceTimersByTime(AUTO_LAUNCH_TIMEOUT_MS))

      expect(game.loadGame).not.toHaveBeenCalled()
      expect(result.current.autoLaunchArmed).toBe(false)
      expect(mocks.notifyError).toHaveBeenCalledWith(
        'Waiting for the VR headset to connect.',
      )
    })
  })
})
