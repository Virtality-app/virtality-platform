import { describe, expect, it } from 'vitest'
import { shouldFollowActiveGame } from './control-panel-mode'

describe('shouldFollowActiveGame', () => {
  it('moves to Games while a game is loading, loaded or unloading', () => {
    expect(shouldFollowActiveGame('loading', 'main')).toBe(true)
    expect(shouldFollowActiveGame('loaded', 'free')).toBe(true)
    expect(shouldFollowActiveGame('unloading', 'immersive')).toBe(true)
  })

  it('stays put with no game on the headset, or already in Games', () => {
    expect(shouldFollowActiveGame('idle', 'main')).toBe(false)
    expect(shouldFollowActiveGame('loaded', 'game')).toBe(false)
  })
})
