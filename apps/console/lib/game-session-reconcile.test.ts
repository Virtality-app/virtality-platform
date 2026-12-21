import { describe, expect, it } from 'vitest'
import type { GameRunEndPayload } from '@virtality/shared/types'
import {
  decideGameReconcile,
  decideLoadedGameSync,
  type OpenGameSessionRecord,
} from './game-session-reconcile'

const run = (runNumber: number): GameRunEndPayload => ({
  runNumber,
  score: 10,
  level: 1,
  bestCombo: 2,
  cubesPlaced: 3,
  bombsDefused: 0,
  bombsExploded: 0,
  runSec: 60,
  plankSec: 40,
  cutShort: false,
})

const session = (
  overrides: Partial<OpenGameSessionRecord> = {},
): OpenGameSessionRecord => ({
  id: 'session-1',
  patientId: 'patient-1',
  gameId: 'game-1',
  gameKey: 'PlankObjectCatcher',
  gameTitle: 'Plank Object Catcher',
  startedAt: 1_000,
  savedRunNumbers: [],
  ...overrides,
})

const loaded = (runs: GameRunEndPayload[] = [], currentRunNumber = null) => ({
  game: 'PlankObjectCatcher',
  currentRunNumber,
  runs,
  paused: false,
  setupStep: null,
})
const nothingLoaded = {
  game: null,
  currentRunNumber: null,
  runs: [],
  paused: false,
  setupStep: null,
}

describe('decideGameReconcile', () => {
  it('picks up the open session for the same game and saves only the runs it missed', () => {
    const decision = decideGameReconcile(
      { ...loaded([run(1), run(2), run(3)]), currentRunNumber: 4 },
      [session({ savedRunNumbers: [1, 2] })],
      'patient-1',
    )

    expect(decision.resume?.session.id).toBe('session-1')
    expect(decision.resume?.currentRunNumber).toBe(4)
    expect(decision.resume?.runs).toHaveLength(3)
    expect(decision.resume?.missedRuns.map((r) => r.runNumber)).toEqual([3])
    expect(decision.close).toEqual([])
    expect(decision.unloadHeadset).toBe(false)
  })

  it('closes older open sessions while picking up the newest', () => {
    const decision = decideGameReconcile(
      loaded(),
      [session({ id: 'newest' }), session({ id: 'stale' })],
      'patient-1',
    )

    expect(decision.resume?.session.id).toBe('newest')
    expect(decision.close).toEqual(['stale'])
  })

  it('unloads a loaded game that has no open session', () => {
    expect(decideGameReconcile(loaded(), [], 'patient-1')).toEqual({
      resume: null,
      close: [],
      unloadHeadset: true,
    })
  })

  it('closes the session and unloads when the headset runs a different game', () => {
    expect(
      decideGameReconcile(
        { ...loaded(), game: 'OtherGame' },
        [session()],
        'patient-1',
      ),
    ).toEqual({ resume: null, close: ['session-1'], unloadHeadset: true })
  })

  it("does not pick up another patient's session", () => {
    expect(
      decideGameReconcile(
        loaded(),
        [session({ patientId: 'patient-2' })],
        'patient-1',
      ),
    ).toEqual({ resume: null, close: ['session-1'], unloadHeadset: true })
  })

  it('closes sessions left open when the headset has no game loaded', () => {
    expect(
      decideGameReconcile(
        nothingLoaded,
        [session({ id: 'a' }), session({ id: 'b' })],
        'patient-1',
      ),
    ).toEqual({ resume: null, close: ['a', 'b'], unloadHeadset: false })
  })

  it('does nothing when neither side has a game', () => {
    expect(decideGameReconcile(nothingLoaded, [], 'patient-1')).toEqual({
      resume: null,
      close: [],
      unloadHeadset: false,
    })
  })
})

describe('decideLoadedGameSync', () => {
  it('carries on when the headset still runs the game', () => {
    expect(
      decideLoadedGameSync('PlankObjectCatcher', {
        ...loaded([run(1)]),
        currentRunNumber: 2,
      }),
    ).toEqual({
      kind: 'sync',
      currentRunNumber: 2,
      runs: [run(1)],
      paused: false,
    })
  })

  it('ends the session when the headset has no game', () => {
    expect(decideLoadedGameSync('PlankObjectCatcher', nothingLoaded)).toEqual({
      kind: 'lost',
      unloadHeadset: false,
    })
  })

  it('ends the session and unloads when the headset runs another game', () => {
    expect(
      decideLoadedGameSync('PlankObjectCatcher', {
        ...loaded(),
        game: 'OtherGame',
      }),
    ).toEqual({ kind: 'lost', unloadHeadset: true })
  })
})

describe('the headset pause', () => {
  it('carries over when a session is picked back up', () => {
    const decision = decideGameReconcile(
      { ...loaded(), paused: true },
      [session()],
      'patient-1',
    )
    expect(decision.resume?.paused).toBe(true)
  })

  it('carries over when the headset rejoins mid-game', () => {
    expect(
      decideLoadedGameSync('PlankObjectCatcher', { ...loaded(), paused: true }),
    ).toMatchObject({ kind: 'sync', paused: true })
  })
})
