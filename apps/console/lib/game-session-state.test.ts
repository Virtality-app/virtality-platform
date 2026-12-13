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
      }),
    ).toBe(loading)
  })

  it('merges the runs the headset reports after it rejoins', () => {
    const state = apply(
      { type: 'loadSent', gameKey: 'G', gameTitle: 'Game' },
      { type: 'loadAck' },
      { type: 'runEnded', run: run(1) },
      { type: 'headsetSynced', currentRunNumber: 3, runs: [run(1), run(2)] },
    )
    expect(state.runs.map((r) => r.runNumber)).toEqual([1, 2])
    expect(state.currentRunNumber).toBe(3)
  })

  it('ignores a headset sync while idle', () => {
    expect(
      apply({ type: 'headsetSynced', currentRunNumber: 1, runs: [run(1)] }),
    ).toEqual(initialGameSessionState)
  })
})
