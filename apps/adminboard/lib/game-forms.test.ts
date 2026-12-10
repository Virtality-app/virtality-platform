import { describe, expect, it } from 'vitest'
import {
  GAME_FORM_DEFAULTS,
  gameFormSchema,
  gameFormValuesOf,
  gameThumbnailProblem,
  isValidGameId,
} from './game-forms'

const messages = (result: { error?: { issues: { message: string }[] } }) =>
  result.error?.issues.map((issue) => issue.message)

const valid = {
  ...GAME_FORM_DEFAULTS,
  gameKey: 'PlankObjectCatcher',
  title: 'Plank',
}

describe('isValidGameId', () => {
  it('follows the server pattern', () => {
    expect(isValidGameId('PlankObjectCatcher')).toBe(true)
    expect(isValidGameId('Game_2')).toBe(true)
    expect(isValidGameId('2Game')).toBe(false)
    expect(isValidGameId('Plank Catcher')).toBe(false)
    expect(isValidGameId('a'.repeat(65))).toBe(false)
  })
})

describe('gameFormSchema', () => {
  it('accepts a Game ID and a title', () => {
    expect(gameFormSchema.safeParse(valid).success).toBe(true)
  })

  it('asks for a Game ID and a title', () => {
    expect(messages(gameFormSchema.safeParse(GAME_FORM_DEFAULTS))).toEqual([
      'Enter the Game ID',
      'Enter a title',
    ])
  })

  it('explains an invalid Game ID', () => {
    expect(
      messages(
        gameFormSchema.safeParse({ ...valid, gameKey: 'plank-catcher' }),
      ),
    ).toEqual([
      'Start with a letter, then use only letters, digits and underscores (64 at most)',
    ])
  })

  it('limits the title and description', () => {
    expect(
      messages(
        gameFormSchema.safeParse({
          ...valid,
          title: 'x'.repeat(121),
          description: 'x'.repeat(501),
        }),
      ),
    ).toEqual([
      'The title can be 120 characters at most',
      'The description can be 500 characters at most',
    ])
  })

  it('rejects a thumbnail that is not JPEG, PNG or WebP', () => {
    const gif = new File(['x'], 'a.gif', { type: 'image/gif' })
    expect(
      messages(gameFormSchema.safeParse({ ...valid, thumbnail: gif })),
    ).toEqual(['The thumbnail must be a JPEG, PNG or WebP image up to 5 MB'])
  })
})

describe('gameThumbnailProblem', () => {
  it('accepts the three formats up to 5 MB', () => {
    for (const type of ['image/jpeg', 'image/png', 'image/webp']) {
      expect(gameThumbnailProblem({ type, size: 5 * 1024 * 1024 })).toBeNull()
    }
  })

  it('rejects a file over 5 MB', () => {
    expect(
      gameThumbnailProblem({ type: 'image/png', size: 5 * 1024 * 1024 + 1 }),
    ).not.toBeNull()
  })
})

describe('gameFormValuesOf', () => {
  it('turns a missing description into an empty string', () => {
    expect(
      gameFormValuesOf({
        gameKey: 'A',
        title: 'T',
        description: null,
        needsRoomScan: true,
      }),
    ).toEqual({
      gameKey: 'A',
      title: 'T',
      description: '',
      needsRoomScan: true,
      thumbnail: undefined,
    })
  })
})
