import { describe, expect, it } from 'vitest'
import {
  parseGameLoadFailedPayload,
  parseGameLoadPayload,
  parseGameStatePayload,
  parseSpaceSetupStartAckPayload,
  parseSpaceStatusPayload,
  parseGameRunEndPayload,
  parseGameRunStartPayload,
} from './game-payloads.js'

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
    })
    expect(parseGameLoadFailedPayload({ reason: 'tired' })).toBeNull()
  })

  it('parses onGameState with a run in progress and finished runs', () => {
    const state = {
      game: 'PlankObjectCatcher',
      currentRunNumber: 3,
      runs: [roundEnd],
    }
    expect(parseGameStatePayload(JSON.stringify(state))).toEqual(state)
  })

  it('parses onGameState with no game loaded', () => {
    expect(
      parseGameStatePayload({ game: null, currentRunNumber: null, runs: [] }),
    ).toEqual({ game: null, currentRunNumber: null, runs: [] })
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

  it('parses spaceStatus', () => {
    expect(
      parseSpaceStatusPayload('{"access":true,"scanned":true,"usable":null}'),
    ).toEqual({ access: true, scanned: true, usable: null })
    expect(
      parseSpaceStatusPayload({ access: false, scanned: null, usable: null }),
    ).toEqual({ access: false, scanned: null, usable: null })
    expect(parseSpaceStatusPayload({ access: 'yes' })).toBeNull()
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
