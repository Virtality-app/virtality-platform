import { describe, expect, it } from 'vitest'
import {
  gamePublishBlockReason,
  gamePublishPreconditionLabel,
  gameRowActions,
} from './game-admin-row'
import { gameErrorMessage } from './game-errors'

describe('gameRowActions', () => {
  it('offers Unpublish only for a Published game', () => {
    expect(gameRowActions({ state: 'Published' })).toEqual([
      'Edit',
      'Unpublish',
      'Delete',
    ])
    expect(gameRowActions({ state: 'Draft' })).toEqual([
      'Edit',
      'Publish',
      'Delete',
    ])
    expect(gameRowActions({ state: 'Unpublished' })).toEqual([
      'Edit',
      'Publish',
      'Delete',
    ])
  })
})

describe('gamePublishPreconditionLabel', () => {
  it('names what is missing', () => {
    expect(
      gamePublishPreconditionLabel({ title: '', thumbnailUrl: null }),
    ).toBe('Add a title and a thumbnail to publish')
    expect(
      gamePublishPreconditionLabel({ title: 'Plank', thumbnailUrl: null }),
    ).toBe('Add a thumbnail to publish')
    expect(
      gamePublishPreconditionLabel({ title: '  ', thumbnailUrl: 'x' }),
    ).toBe('Add a title to publish')
  })

  it('is null when the game can be published', () => {
    expect(
      gamePublishPreconditionLabel({ title: 'Plank', thumbnailUrl: 'x' }),
    ).toBeNull()
  })
})

describe('gameErrorMessage', () => {
  it('maps the server code to copy', () => {
    const error = Object.assign(new Error('raw'), {
      data: { code: 'GAME_ID_TAKEN' },
    })
    expect(gameErrorMessage(error)).toBe(
      'Another game already has this Game ID.',
    )
  })

  it('falls back to the error message', () => {
    expect(gameErrorMessage(new Error('Network down'))).toBe('Network down')
  })
})

describe('gamePublishBlockReason', () => {
  it('asks to save unsaved changes first', () => {
    expect(
      gamePublishBlockReason({ title: 'Plank', thumbnailUrl: 'x' }, true),
    ).toBe('Save your changes before publishing')
  })

  it('falls back to the saved row', () => {
    expect(
      gamePublishBlockReason({ title: 'Plank', thumbnailUrl: null }, false),
    ).toBe('Add a thumbnail to publish')
  })
})
