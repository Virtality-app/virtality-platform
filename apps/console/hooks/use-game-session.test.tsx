import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { VRDevice } from '@/types/models'
import {
  GAME_LOAD_ACK_TIMEOUT_MS,
  GAME_END_ACK_TIMEOUT_MS,
  GAME_PAUSE_ACK_TIMEOUT_MS,
  GAME_REATTACH_WAIT_MS,
  useGameSession,
} from './use-game-session'

const mocks = vi.hoisted(() => ({
  start: vi.fn(),
  record: vi.fn(),
  end: vi.fn(),
  invalidate: vi.fn(),
  notifyError: vi.fn(),
  notifyInfo: vi.fn(),
  openGameSessions: vi.fn(),
  track: vi.fn(),
  clientLog: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

vi.mock('@virtality/react-query', () => ({
  getQueryClient: () => ({ invalidateQueries: mocks.invalidate }),
  useORPC: () => ({
    patientSession: {
      list: { key: () => ['patientSession', 'list'] },
      openGameSessions: { call: mocks.openGameSessions },
    },
  }),
  useStartGameSession: () => ({ mutateAsync: mocks.start }),
  useRecordGameRun: () => ({ mutateAsync: mocks.record }),
  useEndGameSession: () => ({ mutateAsync: mocks.end }),
}))
vi.mock('@/lib/notify', () => ({
  notify: { error: mocks.notifyError, info: mocks.notifyInfo },
}))
vi.mock('@/lib/analytics-contract', () => ({
  trackAnalyticsEvent: mocks.track,
}))
vi.mock('@/lib/client-log', () => ({ clientLog: mocks.clientLog }))

const run = (runNumber: number, cutShort = false) => ({
  runNumber,
  score: 5,
  level: 1,
  bestCombo: 1,
  cubesPlaced: 1,
  bombsDefused: 0,
  bombsExploded: 0,
  runSec: 10,
  plankSec: 4,
  cutShort,
})

function makeDevice(id = 'device-1') {
  const socket = Object.assign(new EventEmitter(), { connected: true })
  const game = {
    Load: vi.fn(),
    End: vi.fn(),
    StateRequest: vi.fn(),
    Pause: vi.fn(),
  }
  const device = {
    data: { id, deviceId: `room-${id}` },
    socket,
    events: { game },
  } as unknown as VRDevice
  return { device, socket, game }
}

function setup() {
  const fake = makeDevice()
  const hook = renderHook(() => useGameSession(fake.device, 'patient-1'))
  return { ...fake, ...hook }
}

const request = {
  gameId: 'cat-1',
  gameKey: 'PlankObjectCatcher',
  gameTitle: 'Plank Object Catcher',
  language: 'en',
}

beforeEach(() => {
  mocks.start.mockResolvedValue({})
  mocks.record.mockResolvedValue({})
  mocks.end.mockResolvedValue({})
  mocks.openGameSessions.mockResolvedValue([])
})

afterEach(async () => {
  cleanup()
  // Unmounting ends an open session; let that save settle before the next test.
  await new Promise((resolve) => setTimeout(resolve, 0))
  vi.clearAllMocks()
})

describe('useGameSession', () => {
  it('sends the load with the Game ID and language, and waits for the ack', () => {
    const { result, game } = setup()
    act(() => void result.current.load(request))

    expect(game.Load).toHaveBeenCalledWith({
      game: 'PlankObjectCatcher',
      language: 'en',
    })
    expect(result.current.state.status).toBe('loading')
    expect(mocks.start).not.toHaveBeenCalled()
  })

  it('starts the Game Session on the load ack, once', async () => {
    const { result, socket } = setup()
    act(() => void result.current.load(request))
    act(() => {
      socket.emit('onGameLoadAck')
      socket.emit('onGameLoadAck')
    })

    await waitFor(() => expect(mocks.start).toHaveBeenCalledTimes(1))
    expect(mocks.start).toHaveBeenCalledWith(
      expect.objectContaining({ gameId: 'cat-1', patientId: 'patient-1' }),
    )
    expect(result.current.state.status).toBe('loaded')
  })

  it('saves the cut-short run before it ends the session on unload', async () => {
    const order: string[] = []
    let finishRun!: () => void
    mocks.record.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          finishRun = () => {
            order.push('run settled')
            resolve()
          }
        }),
    )
    mocks.end.mockImplementation(async () => void order.push('end'))

    const { result, socket, game } = setup()
    act(() => void result.current.load(request))
    act(() => void socket.emit('onGameLoadAck'))
    act(
      () => void socket.emit('onRoundStart', JSON.stringify({ runNumber: 1 })),
    )
    expect(result.current.state.currentRunNumber).toBe(1)

    act(() => result.current.unload())
    expect(game.End).toHaveBeenCalled()
    act(() => {
      socket.emit('onRoundEnd', JSON.stringify(run(1, true)))
      socket.emit('onGameEndAck')
    })

    await waitFor(() => expect(mocks.record).toHaveBeenCalledTimes(1))
    expect(mocks.end).not.toHaveBeenCalled()
    finishRun()
    await waitFor(() => expect(mocks.end).toHaveBeenCalledTimes(1))
    expect(order).toEqual(['run settled', 'end'])
    expect(mocks.end).toHaveBeenCalledWith(
      expect.objectContaining({ endReason: 'STOPPED' }),
    )
    expect(result.current.state.status).toBe('idle')
  })

  it('drops an invalid run payload', () => {
    const { result, socket } = setup()
    act(() => void result.current.load(request))
    act(() => void socket.emit('onGameLoadAck'))
    act(() => void socket.emit('onRoundEnd', '{"runNumber":"x"}'))

    expect(result.current.state.runs).toEqual([])
    expect(mocks.record).not.toHaveBeenCalled()
  })

  it('closes the session TIMED_OUT when the headset unloads it for inactivity', async () => {
    const { result, socket, game } = setup()
    act(() => void result.current.load(request))
    act(() => void socket.emit('onGameLoadAck'))
    act(() => {
      socket.emit('onRoundEnd', JSON.stringify(run(1, true)))
      socket.emit('onGameEnd')
    })

    await waitFor(() => expect(mocks.end).toHaveBeenCalledTimes(1))
    expect(mocks.end).toHaveBeenCalledWith(
      expect.objectContaining({ endReason: 'TIMED_OUT' }),
    )
    expect(mocks.record).toHaveBeenCalledTimes(1)
    expect(mocks.notifyInfo).toHaveBeenCalledWith({
      key: 'game.timedOut',
      ns: 'patient-dashboard',
    })
    expect(game.End).not.toHaveBeenCalled()
    expect(result.current.state.status).toBe('idle')
  })

  it('ignores a headset-sent onGameEnd while nothing is loaded', () => {
    const { result, socket } = setup()
    act(() => void result.current.load(request))
    act(() => void socket.emit('onGameEnd'))
    expect(result.current.state.status).toBe('loading')
    expect(mocks.notifyInfo).not.toHaveBeenCalled()
  })

  it('says why at once when the headset refuses the load, and opens nothing', () => {
    const { result, socket } = setup()
    act(() => void result.current.load(request))
    act(
      () =>
        void socket.emit(
          'onGameLoadFailed',
          JSON.stringify({ reason: 'busy' }),
        ),
    )

    expect(result.current.state.status).toBe('idle')
    expect(mocks.notifyError).toHaveBeenCalledWith({
      key: 'game.loadRefused.busy',
      ns: 'patient-dashboard',
    })
  })

  it('leaves a refusal for the room to the room scan dialog', () => {
    const { result, socket, game } = setup()
    act(() => void result.current.load(request))
    act(
      () =>
        void socket.emit(
          'onGameLoadFailed',
          JSON.stringify({ reason: 'roomNotUsable' }),
        ),
    )

    expect(result.current.state.status).toBe('idle')
    expect(mocks.notifyError).not.toHaveBeenCalled()
    expect(mocks.track).toHaveBeenCalledWith('game_load_failed', {
      game_id: 'PlankObjectCatcher',
      reason: 'room_not_usable',
      room_problem: null,
    })
    expect(mocks.start).not.toHaveBeenCalled()
    expect(game.End).not.toHaveBeenCalled()
  })

  it('records what the room is missing when the headset says', () => {
    const { result, socket } = setup()
    act(() => void result.current.load(request))
    act(
      () =>
        void socket.emit(
          'onGameLoadFailed',
          JSON.stringify({ reason: 'roomNotUsable', problem: 'noRoomAccess' }),
        ),
    )

    expect(result.current.state.status).toBe('idle')
    expect(mocks.track).toHaveBeenCalledWith('game_load_failed', {
      game_id: 'PlankObjectCatcher',
      reason: 'room_not_usable',
      room_problem: 'no_room_access',
    })
    expect(mocks.clientLog.warn).toHaveBeenCalledWith(
      'console.game.load.refused',
      {
        gameKey: 'PlankObjectCatcher',
        reason: 'roomNotUsable',
        problem: 'noRoomAccess',
        consoleStatus: 'loading',
      },
    )
  })

  it('logs a refusal it cannot read instead of dropping it silently', () => {
    const { result, socket } = setup()
    act(() => void result.current.load(request))
    act(() => void socket.emit('onGameLoadFailed', '{"reason":"tired"}'))

    expect(result.current.state.status).toBe('loading')
    expect(mocks.clientLog.warn).toHaveBeenCalledWith(
      'console.game.load_failed.unparsed',
      { payload: '{"reason":"tired"}' },
    )
  })

  it('stores the headset on the session it opens', async () => {
    const { result, socket } = setup()
    act(() => void result.current.load(request))
    act(() => void socket.emit('onGameLoadAck'))

    await waitFor(() => expect(mocks.start).toHaveBeenCalledTimes(1))
    expect(mocks.start).toHaveBeenCalledWith(
      expect.objectContaining({ roomCode: 'room-device-1' }),
    )
  })

  it('asks the headset what it has loaded on mount and when it rejoins', () => {
    const { socket, game } = setup()
    expect(game.StateRequest).toHaveBeenCalledTimes(1)
    act(() => void socket.emit('roomComplete'))
    expect(game.StateRequest).toHaveBeenCalledTimes(2)
  })

  describe('after a reload', () => {
    const openSession = {
      id: 'session-open',
      patientId: 'patient-1',
      sessionGame: {
        gameId: 'cat-1',
        gameKey: 'PlankObjectCatcher',
        gameTitle: 'Plank Object Catcher',
        startedAt: new Date(1_000).toISOString(),
        runs: [{ runNumber: 1 }],
      },
    }
    const gameState = (game: string | null, runs = [run(1), run(2)]) =>
      JSON.stringify({ game, currentRunNumber: game ? 3 : null, runs })

    it('picks up the open session and saves the runs it missed', async () => {
      mocks.openGameSessions.mockResolvedValue([openSession])
      const { result, socket } = setup()

      act(
        () => void socket.emit('onGameState', gameState('PlankObjectCatcher')),
      )

      await waitFor(() => expect(result.current.state.status).toBe('loaded'))
      expect(mocks.openGameSessions).toHaveBeenCalledWith({
        deviceId: 'room-device-1',
      })
      expect(result.current.state).toMatchObject({
        gameKey: 'PlankObjectCatcher',
        gameTitle: 'Plank Object Catcher',
        currentRunNumber: 3,
        sessionStartedAt: 1_000,
      })
      expect(result.current.state.runs).toHaveLength(2)
      await waitFor(() => expect(mocks.record).toHaveBeenCalledTimes(1))
      expect(mocks.record).toHaveBeenCalledWith({
        sessionId: 'session-open',
        run: run(2),
      })
      expect(mocks.start).not.toHaveBeenCalled()

      // It is this page's session now: an unload closes it.
      act(() => result.current.unload())
      act(() => void socket.emit('onGameEndAck'))
      await waitFor(() =>
        expect(mocks.end).toHaveBeenCalledWith({
          sessionId: 'session-open',
          endReason: 'STOPPED',
        }),
      )
    })

    it('shows the game paused when the headset has it paused', async () => {
      mocks.openGameSessions.mockResolvedValue([openSession])
      const { result, socket } = setup()

      act(
        () =>
          void socket.emit(
            'onGameState',
            JSON.stringify({
              game: 'PlankObjectCatcher',
              currentRunNumber: 3,
              runs: [],
              paused: true,
            }),
          ),
      )

      await waitFor(() => expect(result.current.state.status).toBe('loaded'))
      expect(result.current.state.paused).toBe(true)
    })

    it('closes a session the headset is no longer running', async () => {
      mocks.openGameSessions.mockResolvedValue([openSession])
      const { result, socket, game } = setup()

      act(() => void socket.emit('onGameState', gameState(null, [])))

      await waitFor(() =>
        expect(mocks.end).toHaveBeenCalledWith({
          sessionId: 'session-open',
          endReason: 'INTERRUPTED',
        }),
      )
      expect(game.End).not.toHaveBeenCalled()
      expect(result.current.state.status).toBe('idle')
    })

    it('unloads a game that has no open session, and saves nothing', async () => {
      const { result, socket, game } = setup()

      act(
        () => void socket.emit('onGameState', gameState('PlankObjectCatcher')),
      )

      await waitFor(() => expect(game.End).toHaveBeenCalledTimes(1))
      expect(mocks.end).not.toHaveBeenCalled()
      expect(mocks.record).not.toHaveBeenCalled()
      expect(result.current.state.status).toBe('idle')
    })

    it('holds a load until the check is done', async () => {
      let answer!: (value: unknown) => void
      mocks.openGameSessions.mockReturnValue(
        new Promise((resolve) => (answer = resolve)),
      )
      const { result, socket, game } = setup()
      act(() => void socket.emit('onGameState', gameState(null, [])))

      let sent = true
      act(() => void (sent = result.current.load(request)))
      expect(sent).toBe(false)
      expect(game.Load).not.toHaveBeenCalled()

      await act(async () => answer([]))
      act(() => void (sent = result.current.load(request)))
      expect(sent).toBe(true)
    })
  })

  it('tells the physio and unloads when the server refuses the start', async () => {
    mocks.start.mockRejectedValue({ code: 'FORBIDDEN' })
    const { result, socket, game } = setup()
    act(() => void result.current.load(request))
    act(() => void socket.emit('onGameLoadAck'))

    await waitFor(() => expect(mocks.notifyError).toHaveBeenCalled())
    expect(game.End).toHaveBeenCalled()
    expect(result.current.state.status).toBe('idle')
    expect(mocks.end).not.toHaveBeenCalled()
  })

  it('pauses and resumes on the headset, one request at a time', () => {
    const { result, socket, game } = setup()
    act(() => void result.current.load(request))
    act(() => void socket.emit('onGameLoadAck'))

    act(() => result.current.togglePause())
    act(() => result.current.togglePause())
    expect(game.Pause).toHaveBeenCalledTimes(1)
    expect(result.current.state).toMatchObject({
      paused: false,
      pausePending: true,
    })

    act(() => void socket.emit('onGamePauseAck'))
    expect(result.current.state).toMatchObject({
      paused: true,
      pausePending: false,
    })

    act(() => result.current.togglePause())
    act(() => void socket.emit('onGamePauseAck'))
    expect(game.Pause).toHaveBeenCalledTimes(2)
    expect(result.current.state.paused).toBe(false)
  })

  it('does not pause before the game is loaded', () => {
    const { result, socket, game } = setup()
    act(() => result.current.togglePause())
    act(() => void result.current.load(request))
    act(() => result.current.togglePause())
    act(() => void socket.emit('onGamePauseAck'))

    expect(game.Pause).not.toHaveBeenCalled()
    expect(result.current.state.paused).toBe(false)
  })

  it('forgets the pause when the session ends', async () => {
    const { result, socket } = setup()
    act(() => void result.current.load(request))
    act(() => void socket.emit('onGameLoadAck'))
    act(() => result.current.togglePause())
    act(() => void socket.emit('onGamePauseAck'))
    act(() => result.current.unload())
    act(() => void socket.emit('onGameEndAck'))

    await waitFor(() => expect(mocks.end).toHaveBeenCalledTimes(1))
    expect(result.current.state).toMatchObject({
      status: 'idle',
      paused: false,
    })
  })

  it('ignores an end ack when nothing is loaded', () => {
    const { result, socket } = setup()
    act(() => void socket.emit('onGameEndAck'))
    expect(result.current.state.status).toBe('idle')
    expect(mocks.end).not.toHaveBeenCalled()
  })

  it('ignores a late end ack that is not the answer to an unload', async () => {
    const { result, socket } = setup()
    act(() => void result.current.load(request))
    act(() => void socket.emit('onGameLoadAck'))
    act(() => void socket.emit('onGameEndAck'))

    expect(result.current.state.status).toBe('loaded')
    expect(mocks.end).not.toHaveBeenCalled()
  })

  it('unloads an orphaned game when a load ack arrives while idle, and saves nothing', () => {
    const { result, socket, game } = setup()
    act(() => void socket.emit('onGameLoadAck'))

    expect(game.End).toHaveBeenCalledTimes(1)
    expect(result.current.state.status).toBe('idle')
    expect(mocks.start).not.toHaveBeenCalled()
  })

  it('keeps recording runs that arrive while unloading', async () => {
    const { result, socket } = setup()
    act(() => void result.current.load(request))
    act(() => void socket.emit('onGameLoadAck'))
    act(() => result.current.unload())
    act(() => void socket.emit('onRoundEnd', JSON.stringify(run(1, true))))

    await waitFor(() => expect(mocks.record).toHaveBeenCalledTimes(1))
    expect(result.current.state.runs).toHaveLength(1)
  })

  describe('with fake timers', () => {
    beforeEach(() => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
    })
    afterEach(() => {
      vi.useRealTimers()
    })

    it('stays unloading and unresponsive when the headset never acks, until retry or close', async () => {
      const { result, socket, game } = setup()
      act(() => void result.current.load(request))
      act(() => void socket.emit('onGameLoadAck'))
      act(() => result.current.unload())

      act(() => void vi.advanceTimersByTime(GAME_END_ACK_TIMEOUT_MS))
      expect(result.current.state.status).toBe('unloading')
      expect(result.current.state.unresponsive).toBe(true)
      expect(mocks.end).not.toHaveBeenCalled()

      act(() => result.current.unload())
      expect(game.End).toHaveBeenCalledTimes(2)
      expect(result.current.state.unresponsive).toBe(false)

      act(() => void vi.advanceTimersByTime(GAME_END_ACK_TIMEOUT_MS))
      act(() => result.current.closeSession())
      await waitFor(() => expect(mocks.end).toHaveBeenCalledTimes(1))
      expect(mocks.end).toHaveBeenCalledWith(
        expect.objectContaining({ endReason: 'INTERRUPTED' }),
      )
      expect(result.current.state.status).toBe('idle')
    })

    it('says so when the headset does not answer a pause, and lets the physio try again', () => {
      const { result, socket, game } = setup()
      act(() => void result.current.load(request))
      act(() => void socket.emit('onGameLoadAck'))
      act(() => result.current.togglePause())

      act(() => void vi.advanceTimersByTime(GAME_PAUSE_ACK_TIMEOUT_MS))
      expect(mocks.notifyError).toHaveBeenCalledWith({
        key: 'game.pauseNoAnswer',
        ns: 'patient-dashboard',
      })
      expect(result.current.state).toMatchObject({
        paused: false,
        pausePending: false,
      })

      act(() => result.current.togglePause())
      expect(game.Pause).toHaveBeenCalledTimes(2)
    })

    it('waits for a headset that drops mid-game, and carries on when it rejoins with the game', async () => {
      const { result, socket, game } = setup()
      act(() => void result.current.load(request))
      act(() => void socket.emit('onGameLoadAck'))
      act(() => void socket.emit('onRoundEnd', JSON.stringify(run(1))))

      act(() => void socket.emit('memberLeft'))
      expect(result.current.state).toMatchObject({
        status: 'loaded',
        reconnecting: true,
      })
      act(() => void vi.advanceTimersByTime(GAME_REATTACH_WAIT_MS - 1000))
      act(() => void socket.emit('roomComplete'))
      expect(result.current.state.reconnecting).toBe(false)
      expect(game.StateRequest).toHaveBeenCalledTimes(2)

      act(
        () =>
          void socket.emit(
            'onGameState',
            JSON.stringify({
              game: 'PlankObjectCatcher',
              currentRunNumber: null,
              runs: [run(1), run(2)],
            }),
          ),
      )
      expect(result.current.state.runs).toHaveLength(2)
      await waitFor(() => expect(mocks.record).toHaveBeenCalledTimes(2))
      act(() => void vi.advanceTimersByTime(GAME_REATTACH_WAIT_MS))
      expect(mocks.end).not.toHaveBeenCalled()
    })

    it('ends the session INTERRUPTED when the headset does not come back', async () => {
      const { result, socket } = setup()
      act(() => void result.current.load(request))
      act(() => void socket.emit('onGameLoadAck'))
      act(() => void socket.emit('onRoundEnd', JSON.stringify(run(1))))
      act(() => void socket.emit('memberLeft'))
      act(() => void vi.advanceTimersByTime(GAME_REATTACH_WAIT_MS))

      await waitFor(() => expect(mocks.end).toHaveBeenCalledTimes(1))
      expect(mocks.end).toHaveBeenCalledWith(
        expect.objectContaining({ endReason: 'INTERRUPTED' }),
      )
      expect(mocks.record).toHaveBeenCalledTimes(1)
      expect(result.current.state.status).toBe('idle')
    })

    it('ends the session when the headset rejoins without the game', async () => {
      const { result, socket } = setup()
      act(() => void result.current.load(request))
      act(() => void socket.emit('onGameLoadAck'))
      act(() => void socket.emit('memberLeft'))
      act(() => void socket.emit('roomComplete'))
      act(
        () =>
          void socket.emit(
            'onGameState',
            JSON.stringify({ game: null, currentRunNumber: null, runs: [] }),
          ),
      )

      await waitFor(() =>
        expect(mocks.end).toHaveBeenCalledWith(
          expect.objectContaining({ endReason: 'INTERRUPTED' }),
        ),
      )
      expect(result.current.state.status).toBe('idle')
    })

    it('keeps the session open through a socket blip and ends it when the wait runs out', async () => {
      const { result, socket } = setup()
      act(() => void result.current.load(request))
      act(() => void socket.emit('onGameLoadAck'))

      act(() => void socket.emit('disconnect'))
      expect(result.current.state.reconnecting).toBe(true)
      act(() => void vi.advanceTimersByTime(GAME_REATTACH_WAIT_MS - 1000))
      expect(result.current.state.status).toBe('loaded')

      act(() => void socket.emit('roomComplete'))
      expect(result.current.state.reconnecting).toBe(false)
      act(() => void vi.advanceTimersByTime(GAME_REATTACH_WAIT_MS))
      expect(result.current.state.status).toBe('loaded')
      expect(mocks.end).not.toHaveBeenCalled()

      act(() => void socket.emit('disconnect'))
      act(() => void vi.advanceTimersByTime(GAME_REATTACH_WAIT_MS))
      await waitFor(() => expect(mocks.end).toHaveBeenCalledTimes(1))
      expect(mocks.end).toHaveBeenCalledWith(
        expect.objectContaining({ endReason: 'INTERRUPTED' }),
      )
    })
  })

  it('takes the game off the headset and ends INTERRUPTED when the page unmounts', async () => {
    const { result, unmount, game, socket } = setup()
    act(() => void result.current.load(request))
    act(() => void socket.emit('onGameLoadAck'))
    game.End.mockClear()

    unmount()

    expect(game.End).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(mocks.end).toHaveBeenCalledTimes(1))
    expect(mocks.end).toHaveBeenCalledWith(
      expect.objectContaining({ endReason: 'INTERRUPTED' }),
    )
  })

  describe('end and reconnect edge cases', () => {
    beforeEach(() => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
    })
    afterEach(() => {
      vi.useRealTimers()
    })

    it('asks the headset to unload when the load times out', () => {
      const { result, game } = setup()
      act(() => void result.current.load(request))
      game.End.mockClear()
      act(() => void vi.advanceTimersByTime(GAME_LOAD_ACK_TIMEOUT_MS))

      expect(result.current.state.status).toBe('idle')
      expect(game.End).toHaveBeenCalledTimes(1)
      expect(mocks.start).not.toHaveBeenCalled()
    })

    it('ignores the late ack of an abandoned load until the end we sent is acked', async () => {
      const { result, socket } = setup()
      act(() => void result.current.load(request))
      act(() => void vi.advanceTimersByTime(GAME_LOAD_ACK_TIMEOUT_MS))

      act(() => void result.current.load(request))
      act(() => void socket.emit('onGameLoadAck')) // the old load's ack
      expect(result.current.state.status).toBe('loading')
      expect(mocks.start).not.toHaveBeenCalled()

      act(() => void socket.emit('onGameEndAck')) // answer to our unload
      act(() => void socket.emit('onGameLoadAck')) // the new load's ack
      await waitFor(() => expect(mocks.start).toHaveBeenCalledTimes(1))
      expect(result.current.state.status).toBe('loaded')
    })

    it('lets the end ack of an unload settle an earlier orphan end', async () => {
      const { result, socket } = setup()
      act(() => void result.current.load(request))
      act(() => void vi.advanceTimersByTime(GAME_LOAD_ACK_TIMEOUT_MS))

      act(() => void result.current.load(request))
      act(() => result.current.unload())
      act(() => void socket.emit('onGameEndAck'))
      expect(result.current.state.status).toBe('idle')

      act(() => void result.current.load(request))
      act(() => void socket.emit('onGameLoadAck'))
      await waitFor(() => expect(mocks.start).toHaveBeenCalledTimes(1))
    })

    it('clears every timer when the load times out', () => {
      const { result, socket } = setup()
      act(() => void result.current.load(request))
      act(() => void vi.advanceTimersByTime(10_000))
      act(() => void socket.emit('disconnect'))
      act(() => void vi.advanceTimersByTime(GAME_LOAD_ACK_TIMEOUT_MS - 10_000))
      expect(result.current.state.status).toBe('idle')
      mocks.notifyError.mockClear()

      act(() => void vi.advanceTimersByTime(GAME_REATTACH_WAIT_MS))
      expect(mocks.notifyError).not.toHaveBeenCalled()
    })

    it('resends the end when the room completes again while unloading', () => {
      const { result, socket, game } = setup()
      act(() => void result.current.load(request))
      act(() => void socket.emit('onGameLoadAck'))
      act(() => result.current.unload())
      act(() => void socket.emit('disconnect'))
      game.End.mockClear()

      act(() => void socket.emit('roomComplete'))

      expect(game.End).toHaveBeenCalledTimes(1)
      expect(result.current.state.status).toBe('unloading')
    })

    it('sends the end before it closes an unresponsive session', async () => {
      const { result, socket, game } = setup()
      act(() => void result.current.load(request))
      act(() => void socket.emit('onGameLoadAck'))
      act(() => result.current.unload())
      act(() => void vi.advanceTimersByTime(GAME_END_ACK_TIMEOUT_MS))
      game.End.mockClear()

      act(() => result.current.closeSession())

      expect(game.End).toHaveBeenCalledTimes(1)
      await waitFor(() => expect(mocks.end).toHaveBeenCalledTimes(1))
      expect(mocks.end).toHaveBeenCalledWith(
        expect.objectContaining({ endReason: 'INTERRUPTED' }),
      )
    })
  })

  it('treats the device going away mid-game as a lost headset', async () => {
    const first = makeDevice('device-1')
    first.socket.connected = true
    const hook = renderHook(
      ({ device }: { device: VRDevice | null }) =>
        useGameSession(device, 'patient-1'),
      { initialProps: { device: first.device as VRDevice | null } },
    )
    act(() => void hook.result.current.load(request))
    act(() => void first.socket.emit('onGameLoadAck'))
    first.game.End.mockClear()

    hook.rerender({ device: null })

    expect(first.game.End).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(mocks.end).toHaveBeenCalledTimes(1))
    expect(mocks.end).toHaveBeenCalledWith(
      expect.objectContaining({ endReason: 'INTERRUPTED' }),
    )
    expect(hook.result.current.state.status).toBe('idle')
  })

  it('says the load failed, not the session interrupted, when the headset leaves before the ack', () => {
    const { result, socket } = setup()
    act(() => void result.current.load(request))
    act(() => void socket.emit('memberLeft'))

    expect(result.current.state.status).toBe('idle')
    expect(mocks.notifyError).toHaveBeenCalledWith({
      key: 'game.loadLost',
      ns: 'patient-dashboard',
    })
    expect(mocks.end).not.toHaveBeenCalled()
  })

  it('does not let a late refusal of an earlier start clobber a new load', async () => {
    let rejectFirst!: (error: unknown) => void
    mocks.start.mockImplementationOnce(
      () =>
        new Promise((_, reject) => {
          rejectFirst = reject
        }),
    )
    const { result, socket, game } = setup()
    act(() => void result.current.load(request))
    act(() => void socket.emit('onGameLoadAck'))
    act(() => result.current.unload())
    act(() => void socket.emit('onGameEndAck'))
    expect(result.current.state.status).toBe('idle')

    act(() => void result.current.load(request))
    expect(result.current.state.status).toBe('loading')
    game.End.mockClear()

    await waitFor(() => expect(mocks.start).toHaveBeenCalledTimes(1))
    rejectFirst({ code: 'FORBIDDEN' })
    await waitFor(() => expect(mocks.notifyError).toHaveBeenCalled())

    expect(result.current.state.status).toBe('loading')
    expect(game.End).not.toHaveBeenCalled()
  })
})
