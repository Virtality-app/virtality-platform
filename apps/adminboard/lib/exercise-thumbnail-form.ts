import { z } from 'zod/v4'
import {
  EXERCISE_THUMBNAIL_FORMATS,
  EXERCISE_THUMBNAIL_MAX_DIMENSION,
  normalizeExerciseThumbnailQuality,
} from './exercise-wizard-thumbnail'

const dimension = (label: string) =>
  z
    .string()
    .trim()
    .refine(
      (text) => {
        const value = Number(text)
        return (
          text !== '' &&
          !Number.isNaN(value) &&
          value >= 1 &&
          value <= EXERCISE_THUMBNAIL_MAX_DIMENSION
        )
      },
      {
        error: `Enter a ${label} from 1 to ${EXERCISE_THUMBNAIL_MAX_DIMENSION}`,
      },
    )
    .transform((text) => Math.round(Number(text)))

/**
 * Thumbnail capture settings. The output is what `captureExerciseThumbnail`
 * takes: numbers, with quality as 0..1.
 */
export const exerciseThumbnailFormSchema = z.object({
  timestampSec: z
    .string()
    .trim()
    .refine((text) => text !== '' && Number(text) >= 0, {
      error: 'Enter 0 seconds or more',
    })
    .transform(Number),
  width: dimension('width'),
  height: dimension('height'),
  format: z.enum(EXERCISE_THUMBNAIL_FORMATS),
  quality: z.string().transform(normalizeExerciseThumbnailQuality),
})
