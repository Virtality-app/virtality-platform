import { describe, expect, it, vi } from 'vitest'
import type { GameRunEndPayload } from '@virtality/shared/types'
import { createGameSessionRecorder } from './game-session-record'

const run = (runNumber: number, cutShort = false): GameRunEndPayload => ({
  runNumber,
  score: 10 * runNumber,
  level: 1,
  bestCombo: 2,
  cubesPlaced: 3,
  bombsDefused: 0,
  bombsExploded: 0,
  runSec: 30,
  plankSec: 20,
  cutShort,
})

function deferred() {
  let resolve!: () => void
  const promise = new Promise<void>((r) => (resolve = r))
  return { promise, resolve }
}

function setup(
  overrides: Partial<Parameters<typeof createGameSessionRecorder>[0]> = {},
) {
  const calls: string[] = []
  const deps = {
    start: vi.fn(async () => void calls.push('start')),
    recordRun: vi.fn(
      async ({ run }: { run: GameRunEndPayload }) =>
        void calls.push(`run${run.runNumber}`),
    ),
    end: vi.fn(
      async ({ endReason }: { endReason: string }) =>
        void calls.push(`end:${endReason}`),
    ),
    onForbidden: vi.fn(),
    onSettled: vi.fn(),
    onError: vi.fn(),
    ...overrides,
  }
  return { calls, deps, recorder: createGameSessionRecorder(deps as never) }
}

describe('createGameSessionRecorder', () => {
  it('starts with a client-made id and the catalog game id', async () => {
    const { deps, recorder } = setup()
    const id = recorder.open('game-1')
    await recorder.flush()
    expect(deps.start).toHaveBeenCalledWith({ id, gameId: 'game-1' })
  })

  it('ignores a second ack while the session is open', async () => {
    const { deps, recorder } = setup()
    recorder.open('game-1')
    expect(recorder.open('game-1')).toBeNull()
    await recorder.flush()
    expect(deps.start).toHaveBeenCalledTimes(1)
  })

  it('holds a run that arrives while the start is in flight', async () => {
    const gate = deferred()
    const { calls, recorder } = setup({
      start: vi.fn(async () => {
        await gate.promise
        calls.push('start')
      }),
    })
    recorder.open('game-1')
    recorder.recordRun(run(1))
    expect(calls).toEqual([])
    gate.resolve()
    await recorder.flush()
    expect(calls).toEqual(['start', 'run1'])
  })

  it('settles the cut-short run before it ends the session', async () => {
    const gate = deferred()
    const { calls, deps, recorder } = setup({
      recordRun: vi.fn(async ({ run }: { run: GameRunEndPayload }) => {
        await gate.promise
        calls.push(`run${run.runNumber}`)
      }),
    })
    recorder.open('game-1')
    recorder.recordRun(run(1))
    recorder.recordRun(run(2, true))
    recorder.end('STOPPED')

    await Promise.resolve()
    expect(deps.end).not.toHaveBeenCalled()

    gate.resolve()
    await recorder.flush()
    expect(calls).toEqual(['start', 'run1', 'run2', 'end:STOPPED'])
    expect(deps.onSettled).toHaveBeenCalledTimes(1)
  })

  it('also waits for queued runs before an INTERRUPTED end', async () => {
    const { calls, recorder } = setup()
    recorder.open('game-1')
    recorder.recordRun(run(1))
    recorder.end('INTERRUPTED')
    await recorder.flush()
    expect(calls).toEqual(['start', 'run1', 'end:INTERRUPTED'])
  })

  it('still ends the session when a run fails to save', async () => {
    const { calls, deps, recorder } = setup({
      recordRun: vi.fn().mockRejectedValue(new Error('boom')),
    })
    recorder.open('game-1')
    recorder.recordRun(run(1))
    recorder.end('STOPPED')
    await recorder.flush()
    expect(calls).toEqual(['start', 'end:STOPPED'])
    expect(deps.onError).toHaveBeenCalled()
  })

  it('saves a repeated run once and drops runs with no open session', async () => {
    const { deps, recorder } = setup()
    recorder.recordRun(run(1))
    recorder.open('game-1')
    recorder.recordRun(run(1))
    recorder.recordRun(run(1))
    await recorder.flush()
    expect(deps.recordRun).toHaveBeenCalledTimes(1)
  })

  it('does nothing on an end with no open session', async () => {
    const { deps, recorder } = setup()
    recorder.end('STOPPED')
    await recorder.flush()
    expect(deps.end).not.toHaveBeenCalled()
    expect(deps.onSettled).not.toHaveBeenCalled()
  })

  it('ends only once when the end and a headset loss both arrive', async () => {
    const { deps, recorder } = setup()
    recorder.open('game-1')
    recorder.end('STOPPED')
    recorder.end('INTERRUPTED')
    await recorder.flush()
    expect(deps.end).toHaveBeenCalledTimes(1)
  })

  it('reports FORBIDDEN and saves nothing else for that session', async () => {
    const { deps, recorder } = setup({
      start: vi.fn().mockRejectedValue({ code: 'FORBIDDEN' }),
    })
    recorder.open('game-1')
    recorder.recordRun(run(1))
    recorder.end('STOPPED')
    await recorder.flush()
    expect(deps.onForbidden).toHaveBeenCalledTimes(1)
    expect(deps.onForbidden).toHaveBeenCalledWith(expect.any(String))
    expect(deps.recordRun).not.toHaveBeenCalled()
    expect(deps.end).not.toHaveBeenCalled()
  })

  it('opens a fresh session after the last one ended', async () => {
    const { deps, recorder } = setup()
    const first = recorder.open('game-1')
    recorder.end('STOPPED')
    const second = recorder.open('game-1')
    await recorder.flush()
    expect(second).not.toBe(first)
    expect(deps.start).toHaveBeenCalledTimes(2)
  })

  it('carries on with an adopted session without starting it again', async () => {
    const { calls, deps, recorder } = setup()

    expect(recorder.adopt('existing')).toBe(true)
    recorder.recordRun(run(3))
    recorder.end('TIMED_OUT')
    await recorder.flush()

    expect(deps.start).not.toHaveBeenCalled()
    expect(deps.recordRun).toHaveBeenCalledWith({
      sessionId: 'existing',
      run: run(3),
    })
    expect(deps.end).toHaveBeenCalledWith({
      sessionId: 'existing',
      endReason: 'TIMED_OUT',
    })
    expect(calls).toEqual(['run3', 'end:TIMED_OUT'])
  })

  it('does not adopt over an open session', () => {
    const { recorder } = setup()
    recorder.open('game-1')
    expect(recorder.adopt('existing')).toBe(false)
  })

  it('closes stale sessions as interrupted, one failure not stopping the rest', async () => {
    const end = vi
      .fn()
      .mockRejectedValueOnce(new Error('gone'))
      .mockResolvedValue(undefined)
    const { deps, recorder } = setup({ end })

    recorder.closeStale(['a', 'b'])
    await recorder.flush()

    expect(end).toHaveBeenCalledWith({
      sessionId: 'a',
      endReason: 'INTERRUPTED',
    })
    expect(end).toHaveBeenCalledWith({
      sessionId: 'b',
      endReason: 'INTERRUPTED',
    })
    expect(deps.onError).toHaveBeenCalledTimes(1)
    expect(deps.onSettled).toHaveBeenCalledTimes(1)
    expect(recorder.isOpen()).toBe(false)
  })
})
