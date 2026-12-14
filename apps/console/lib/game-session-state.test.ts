import { describe, expect, it } from 'vitest'
import type { GameRunEndPayload } from '@virtality/shared/types'
import {
  initialGameSessionState,
  reduceGameSession,
  type GameSessionAction,
} from './game-session-state'

const run = (runNumber: number): GameRunEndPayload => ({
  runNumber,
  score: 1,
  level: 1,
  bestCombo: 1,
  cubesPlaced: 1,
  bombsDefused: 0,
  bombsExploded: 0,
  runSec: 10,
  plankSec: 5,
  cutShort: false,
})

const apply = (...actions: GameSessionAction[]) =>
  actions.reduce(reduceGameSession, initialGameSessionState)

describe('reduceGameSession', () => {
  it('is loading until the headset acks', () => {
    expect(
      apply({ type: 'loadSent', gameKey: 'G', gameTitle: 'Game' }).status,
    ).toBe('loading')
    expect(
      apply(
        { type: 'loadSent', gameKey: 'G', gameTitle: 'Game' },
        { type: 'loadAck' },
      ).status,
    ).toBe('loaded')
  })

  it('ignores an ack nobody asked for and a repeated ack', () => {
    expect(apply({ type: 'loadAck' }).status).toBe('idle')
    const loaded = apply(
      { type: 'loadSent', gameKey: 'G', gameTitle: 'Game' },
      { type: 'loadAck' },
    )
    expect(reduceGameSession(loaded, { type: 'loadAck' })).toBe(loaded)
  })

  it('ignores runs before the game is loaded', () => {
    expect(apply({ type: 'runStarted', runNumber: 1 })).toBe(
      initialGameSessionState,
    )
  })

  it('tracks the run in progress and finished runs in order', () => {
    const state = apply(
      { type: 'loadSent', gameKey: 'G', gameTitle: 'Game' },
      { type: 'loadAck' },
      { type: 'runStarted', runNumber: 2 },
      { type: 'runEnded', run: run(2) },
      { type: 'runEnded', run: run(1) },
    )
    expect(state.currentRunNumber).toBeNull()
    expect(state.runs.map((r) => r.runNumber)).toEqual([1, 2])
  })

  it('keeps a repeated run once', () => {
    const state = apply(
      { type: 'loadSent', gameKey: 'G', gameTitle: 'Game' },
      { type: 'loadAck' },
      { type: 'runEnded', run: run(1) },
      { type: 'runEnded', run: run(1) },
    )
    expect(state.runs).toHaveLength(1)
  })

  it('unloads to idle on the end ack and clears the runs', () => {
    const state = apply(
      { type: 'loadSent', gameKey: 'G', gameTitle: 'Game' },
      { type: 'loadAck' },
      { type: 'runEnded', run: run(1) },
      { type: 'unloadSent' },
    )
    expect(state.status).toBe('unloading')
    expect(reduceGameSession(state, { type: 'ended' })).toBe(
      initialGameSessionState,
    )
  })

  it('keeps the title from when Load was pressed', () => {
    const state = apply({ type: 'loadSent', gameKey: 'G', gameTitle: 'Plank' })
    expect(state.gameTitle).toBe('Plank')
  })

  it('stays unloading, marked unresponsive, until a retry clears it', () => {
    const silent = apply(
      { type: 'loadSent', gameKey: 'G', gameTitle: 'Game' },
      { type: 'loadAck' },
      { type: 'unloadSent' },
      { type: 'unloadTimedOut' },
    )
    expect(silent.status).toBe('unloading')
    expect(silent.unresponsive).toBe(true)
    expect(reduceGameSession(silent, { type: 'unloadSent' }).unresponsive).toBe(
      false,
    )
  })

  it('tracks a console reconnect only while a game is active', () => {
    expect(apply({ type: 'reconnecting' }).reconnecting).toBe(false)
    const state = apply(
      { type: 'loadSent', gameKey: 'G', gameTitle: 'Game' },
      { type: 'reconnecting' },
    )
    expect(state.reconnecting).toBe(true)
    expect(reduceGameSession(state, { type: 'reconnected' }).reconnecting).toBe(
      false,
    )
  })

  it('picks up a session the headset is still running, with its runs', () => {
    const state = apply({
      type: 'resumed',
      gameKey: 'G',
      gameTitle: 'Game',
      sessionStartedAt: 1_000,
      currentRunNumber: 3,
      runs: [run(2), run(1)],
      paused: false,
    })
    expect(state).toMatchObject({
      status: 'loaded',
      gameKey: 'G',
      gameTitle: 'Game',
      sessionStartedAt: 1_000,
      currentRunNumber: 3,
    })
    expect(state.runs.map((r) => r.runNumber)).toEqual([1, 2])
  })

  it('does not resume over a game this page is already running', () => {
    const loading = apply({ type: 'loadSent', gameKey: 'G', gameTitle: 'Game' })
    expect(
      reduceGameSession(loading, {
        type: 'resumed',
        gameKey: 'H',
        gameTitle: 'Other',
        sessionStartedAt: 1,
        currentRunNumber: null,
        runs: [],
        paused: false,
      }),
    ).toBe(loading)
  })

  it('merges the runs the headset reports after it rejoins', () => {
    const state = apply(
      { type: 'loadSent', gameKey: 'G', gameTitle: 'Game' },
      { type: 'loadAck' },
      { type: 'runEnded', run: run(1) },
      {
        type: 'headsetSynced',
        currentRunNumber: 3,
        runs: [run(1), run(2)],
        paused: false,
      },
    )
    expect(state.runs.map((r) => r.runNumber)).toEqual([1, 2])
    expect(state.currentRunNumber).toBe(3)
  })

  it('ignores a headset sync while idle', () => {
    expect(
      apply({
        type: 'headsetSynced',
        currentRunNumber: 1,
        runs: [run(1)],
        paused: false,
      }),
    ).toEqual(initialGameSessionState)
  })
  describe('pause', () => {
    const loaded = () =>
      apply(
        { type: 'loadSent', gameKey: 'G', gameTitle: 'Game' },
        { type: 'loadAck' },
      )

    it('flips on each ack: the wire is a toggle', () => {
      const paused = [{ type: 'pauseSent' }, { type: 'pauseAck' }] as const
      let state = loaded()
      for (const action of paused) state = reduceGameSession(state, action)
      expect(state).toMatchObject({ paused: true, pausePending: false })
      for (const action of paused) state = reduceGameSession(state, action)
      expect(state).toMatchObject({ paused: false, pausePending: false })
    })

    it('sends one request at a time, and none while reconnecting or unloading', () => {
      const pending = reduceGameSession(loaded(), { type: 'pauseSent' })
      expect(reduceGameSession(pending, { type: 'pauseSent' })).toBe(pending)
      const reconnecting = reduceGameSession(loaded(), { type: 'reconnecting' })
      expect(reduceGameSession(reconnecting, { type: 'pauseSent' })).toBe(
        reconnecting,
      )
      const unloading = reduceGameSession(loaded(), { type: 'unloadSent' })
      expect(reduceGameSession(unloading, { type: 'pauseSent' })).toBe(
        unloading,
      )
    })

    it('stops waiting on a timeout, and still flips on a late ack', () => {
      const timedOut = apply(
        { type: 'loadSent', gameKey: 'G', gameTitle: 'Game' },
        { type: 'loadAck' },
        { type: 'pauseSent' },
        { type: 'pauseTimedOut' },
      )
      expect(timedOut.pausePending).toBe(false)
      expect(reduceGameSession(timedOut, { type: 'pauseAck' }).paused).toBe(
        true,
      )
    })

    it('takes the pause from the headset on resume and on rejoin', () => {
      expect(
        apply({
          type: 'resumed',
          gameKey: 'G',
          gameTitle: 'Game',
          sessionStartedAt: 1,
          currentRunNumber: null,
          runs: [],
          paused: true,
        }).paused,
      ).toBe(true)
      const sync = (paused: boolean): GameSessionAction => ({
        type: 'headsetSynced',
        currentRunNumber: null,
        runs: [],
        paused,
      })
      expect(reduceGameSession(loaded(), sync(true)).paused).toBe(true)
      const paused = reduceGameSession(
        reduceGameSession(loaded(), { type: 'pauseSent' }),
        { type: 'pauseAck' },
      )
      expect(reduceGameSession(paused, sync(false)).paused).toBe(false)
    })

    it('ignores an ack with no game loaded, and forgets the pause on end', () => {
      expect(apply({ type: 'pauseAck' })).toBe(initialGameSessionState)
      const paused = reduceGameSession(
        reduceGameSession(loaded(), { type: 'pauseSent' }),
        { type: 'pauseAck' },
      )
      expect(reduceGameSession(paused, { type: 'ended' }).paused).toBe(false)
    })
  })
})
