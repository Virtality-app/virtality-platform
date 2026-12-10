import { describe, expect, it } from 'vitest'
import {
  parseGameLoadPayload,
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
})
