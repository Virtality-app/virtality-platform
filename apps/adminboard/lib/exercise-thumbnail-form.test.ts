import { describe, expect, it } from 'vitest'
import { exerciseThumbnailFormSchema } from './exercise-thumbnail-form'
import { EXERCISE_THUMBNAIL_DEFAULT_FORM } from './exercise-wizard-thumbnail'

describe('exerciseThumbnailFormSchema', () => {
  it('turns the defaults into capture input', () => {
    const input = exerciseThumbnailFormSchema.parse(
      EXERCISE_THUMBNAIL_DEFAULT_FORM,
    )
    expect(input.timestampSec).toBe(0)
    expect(input.format).toBe('jpg')
    expect(input.quality).toBeCloseTo(0.92)
  })

  it('names each bad field', () => {
    const result = exerciseThumbnailFormSchema.safeParse({
      ...EXERCISE_THUMBNAIL_DEFAULT_FORM,
      timestampSec: '-1',
      width: '0',
      height: '9000',
    })
    expect(
      result.error?.issues.map((issue) => [issue.path[0], issue.message]),
    ).toEqual([
      ['timestampSec', 'Enter 0 seconds or more'],
      ['width', 'Enter a width from 1 to 5000'],
      ['height', 'Enter a height from 1 to 5000'],
    ])
  })
})
