import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { VRDevice } from '@/types/models'
import { useGameSession } from './use-game-session'

const mocks = vi.hoisted(() => ({
  start: vi.fn(),
  record: vi.fn(),
  end: vi.fn(),
  invalidate: vi.fn(),
  notifyError: vi.fn(),
}))

vi.mock('@virtality/react-query', () => ({
  getQueryClient: () => ({ invalidateQueries: mocks.invalidate }),
  useORPC: () => ({
    patientSession: { list: { key: () => ['patientSession', 'list'] } },
  }),
  useStartGameSession: () => ({ mutateAsync: mocks.start }),
  useRecordGameRun: () => ({ mutateAsync: mocks.record }),
  useEndGameSession: () => ({ mutateAsync: mocks.end }),
}))
vi.mock('@/lib/notify', () => ({ notify: { error: mocks.notifyError } }))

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

function makeDevice() {
  const socket = Object.assign(new EventEmitter(), { connected: true })
  const game = { Load: vi.fn(), End: vi.fn() }
  const device = { socket, events: { game } } as unknown as VRDevice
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
  language: 'en',
}

beforeEach(() => {
  mocks.start.mockResolvedValue({})
  mocks.record.mockResolvedValue({})
  mocks.end.mockResolvedValue({})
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

  it('ends the session INTERRUPTED when the headset leaves', async () => {
    const { result, socket } = setup()
    act(() => void result.current.load(request))
    act(() => void socket.emit('onGameLoadAck'))
    act(() => void socket.emit('onRoundEnd', JSON.stringify(run(1))))
    act(() => void socket.emit('memberLeft'))

    await waitFor(() => expect(mocks.end).toHaveBeenCalledTimes(1))
    expect(mocks.end).toHaveBeenCalledWith(
      expect.objectContaining({ endReason: 'INTERRUPTED' }),
    )
    expect(mocks.record).toHaveBeenCalledTimes(1)
    expect(result.current.state.status).toBe('idle')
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

  it('ignores an end ack when nothing is loaded', () => {
    const { result, socket } = setup()
    act(() => void socket.emit('onGameEndAck'))
    expect(result.current.state.status).toBe('idle')
    expect(mocks.end).not.toHaveBeenCalled()
  })
})
