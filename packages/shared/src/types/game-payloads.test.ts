import { describe, expect, it } from 'vitest'
import {
  parseGameLoadFailedPayload,
  parseGameLoadPayload,
  parseGameSetupStepPayload,
  parseGameStatePayload,
  parseSpaceSetupStartAckPayload,
  parseSpaceStatusPayload,
  parseGameRunEndPayload,
  parseGameRunStartPayload,
} from './game-payloads.js'
import { GAME_ROOM_PROBLEMS } from './socket-events.js'
import enDashboard from '../translations/en/patient-dashboard.json' with { type: 'json' }
import elDashboard from '../translations/el/patient-dashboard.json' with { type: 'json' }

const roundEnd = {
  runNumber: 2,
  score: 120,
  level: 3,
  bestCombo: 7,
  cubesPlaced: 20,
  bombsDefused: 4,
  bombsExploded: 1,
  runSec: 90.5,
  plankSec: 61.25,
  cutShort: false,
}

describe('game payload parsers', () => {
  it('parses an onRoundEnd sent as JSON text', () => {
    expect(parseGameRunEndPayload(JSON.stringify(roundEnd))).toEqual(roundEnd)
  })

  it('parses an already-parsed payload', () => {
    expect(parseGameRunEndPayload(roundEnd)).toEqual(roundEnd)
  })

  it.each([
    ['text that is not JSON', 'nope'],
    ['a missing field', { ...roundEnd, plankSec: undefined }],
    ['a string number', { ...roundEnd, score: '12' }],
    ['a negative plank time', { ...roundEnd, plankSec: -1 }],
    ['run number zero', { ...roundEnd, runNumber: 0 }],
    ['null', null],
  ])('rejects %s', (_, value) => {
    expect(parseGameRunEndPayload(value)).toBeNull()
  })

  it('parses onRoundStart', () => {
    expect(parseGameRunStartPayload('{"runNumber":1}')).toEqual({
      runNumber: 1,
    })
    expect(parseGameRunStartPayload({ runNumber: 'x' })).toBeNull()
  })

  it('parses onGameLoad', () => {
    expect(
      parseGameLoadPayload({ game: 'PlankObjectCatcher', language: 'English' }),
    ).toEqual({ game: 'PlankObjectCatcher', language: 'English' })
    expect(parseGameLoadPayload({ game: '', language: 'English' })).toBeNull()
  })

  it('parses onGameLoadFailed', () => {
    expect(parseGameLoadFailedPayload('{"reason":"roomNotUsable"}')).toEqual({
      reason: 'roomNotUsable',
      problem: null,
    })
    expect(parseGameLoadFailedPayload({ reason: 'tired' })).toBeNull()
  })

  it('reads what the room check found missing, when the headset says', () => {
    expect(
      parseGameLoadFailedPayload(
        '{"reason":"roomNotUsable","problem":"outsideScannedRoom"}',
      ),
    ).toEqual({ reason: 'roomNotUsable', problem: 'outsideScannedRoom' })
    // A problem this console doesn't know still lets the refusal through.
    expect(
      parseGameLoadFailedPayload({ reason: 'roomNotUsable', problem: 'wet' }),
    ).toEqual({ reason: 'roomNotUsable', problem: null })
  })

  // A problem added to the list must parse and have a room scan error in
  // both languages, or the console's dialog would show a missing key.
  it.each(GAME_ROOM_PROBLEMS)('knows the room problem %s', (problem) => {
    expect(
      parseGameLoadFailedPayload({ reason: 'roomNotUsable', problem }),
    ).toEqual({ reason: 'roomNotUsable', problem })
    expect(enDashboard.game.scan.error.room).toHaveProperty(problem)
    expect(elDashboard.game.scan.error.room).toHaveProperty(problem)
  })

  it('parses onGameState with a run in progress and finished runs', () => {
    const state = {
      game: 'PlankObjectCatcher',
      currentRunNumber: 3,
      runs: [roundEnd],
      paused: false,
      setupStep: null,
    }
    expect(parseGameStatePayload(JSON.stringify(state))).toEqual(state)
  })

  it('parses onGameState with no game loaded', () => {
    expect(
      parseGameStatePayload({ game: null, currentRunNumber: null, runs: [] }),
    ).toEqual({
      game: null,
      currentRunNumber: null,
      runs: [],
      paused: false,
      setupStep: null,
    })
  })

  it('rejects onGameState with a broken run', () => {
    expect(
      parseGameStatePayload({
        game: 'PlankObjectCatcher',
        currentRunNumber: null,
        runs: [{ ...roundEnd, score: -1 }],
      }),
    ).toBeNull()
  })

  it('reads paused from onGameState, and not paused when a build leaves it out', () => {
    const state = {
      game: 'PlankObjectCatcher',
      currentRunNumber: null,
      runs: [],
    }
    expect(parseGameStatePayload({ ...state, paused: true })?.paused).toBe(true)
    expect(parseGameStatePayload(state)?.paused).toBe(false)
    // As headset build 0.1.19 sends it.
    expect(
      parseGameStatePayload(
        '{"game":null,"currentRunNumber":null,"runs":[],"setupStep":null,"paused":false}',
      ),
    ).toEqual({
      game: null,
      currentRunNumber: null,
      runs: [],
      paused: false,
      setupStep: null,
    })
  })

  it('reads setupStep from onGameState, and no step when a build leaves it out', () => {
    const state = {
      game: 'PlankObjectCatcher',
      currentRunNumber: null,
      runs: [],
    }
    expect(
      parseGameStatePayload({ ...state, setupStep: 'takePosition' })?.setupStep,
    ).toBe('takePosition')
    expect(parseGameStatePayload(state)?.setupStep).toBeNull()
    // A malformed step doesn't cost the rest of the state.
    expect(parseGameStatePayload({ ...state, setupStep: 42 })?.game).toBe(
      'PlankObjectCatcher',
    )
  })

  it('parses onGameSetupStep, including a step this console does not know', () => {
    expect(parseGameSetupStepPayload('{"step":"tutorial"}')).toEqual({
      step: 'tutorial',
    })
    expect(parseGameSetupStepPayload({ step: 'calibrate' })).toEqual({
      step: 'calibrate',
    })
    expect(parseGameSetupStepPayload({ step: '' })).toBeNull()
    expect(parseGameSetupStepPayload({})).toBeNull()
    expect(parseGameSetupStepPayload('not json')).toBeNull()
  })

  it('parses spaceStatus', () => {
    expect(
      parseSpaceStatusPayload('{"access":true,"scanned":true,"usable":null}'),
    ).toEqual({ access: true, scanned: true, usable: null })
    expect(
      parseSpaceStatusPayload({ access: false, scanned: null, usable: null }),
    ).toEqual({ access: false, scanned: null, usable: null })
    expect(parseSpaceStatusPayload({ access: 'yes' })).toBeNull()
  })

  it('reads a flag the headset left out as null', () => {
    // As headset build 0.1.19 sends it with no game loaded.
    expect(parseSpaceStatusPayload('{"access":true,"scanned":true}')).toEqual({
      access: true,
      scanned: true,
      usable: null,
    })
    expect(parseSpaceStatusPayload('{"access":false}')).toEqual({
      access: false,
      scanned: null,
      usable: null,
    })
  })

  it('parses spaceSetupStartAck', () => {
    expect(parseSpaceSetupStartAckPayload({ started: true })).toEqual({
      started: true,
    })
    expect(
      parseSpaceSetupStartAckPayload('{"started":false,"reason":"busy"}'),
    ).toEqual({ started: false, reason: 'busy' })
    expect(parseSpaceSetupStartAckPayload({ started: 'no' })).toBeNull()
  })
})
