import { z } from 'zod'

/**
 * A Guide ID: what code asks for a Game Guide by, such as `roomScan`.
 * Letters and digits, starting with a lowercase letter.
 */
export const GAME_GUIDE_KEY_PATTERN = /^[a-z][A-Za-z0-9]*$/

export const GAME_GUIDE_KEY_HINT =
  'Letters and digits, starting with a lowercase letter, like roomScan.'

export const gameGuideKeySchema = z
  .string()
  .trim()
  .min(1, 'Enter a Guide ID.')
  .max(64, 'A Guide ID is at most 64 characters.')
  .regex(GAME_GUIDE_KEY_PATTERN, GAME_GUIDE_KEY_HINT)

export const gameGuideKeyInputSchema = z.object({
  guideKey: gameGuideKeySchema,
})

export const createGameGuideInputSchema = z.object({
  guideKey: gameGuideKeySchema,
  title: z.string().trim().min(1, 'Enter a name.').max(120),
  objectKey: z.string().min(1),
})

export type CreateGameGuideInput = z.infer<typeof createGameGuideInputSchema>

export const changeGameGuideVideoInputSchema = z.object({
  guideKey: gameGuideKeySchema,
  objectKey: z.string().min(1),
})

export type ChangeGameGuideVideoInput = z.infer<
  typeof changeGameGuideVideoInputSchema
>

/** A Game Guide and its video. */
export type GameGuideItem = {
  guideKey: string
  title: string
  objectKey: string
  cdnUrl: string
  createdAt: Date
  updatedAt: Date
}
