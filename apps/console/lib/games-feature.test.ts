import { describe, expect, it } from 'vitest'
import { resolveGamesEnabled } from './games-feature.ts'

describe('resolveGamesEnabled', () => {
  it('defaults to disabled when the flag is unset', () => {
    expect(resolveGamesEnabled(undefined)).toBe(false)
  })

  it('shows games when the flag is true', () => {
    expect(resolveGamesEnabled('true')).toBe(true)
    expect(resolveGamesEnabled('1')).toBe(true)
  })

  it('ignores an unrecognised value', () => {
    expect(resolveGamesEnabled('nope')).toBe(false)
  })
})
