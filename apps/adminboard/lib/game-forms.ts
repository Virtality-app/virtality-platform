import { z } from 'zod/v4'

/** Same pattern the server checks. */
export const GAME_ID_PATTERN = /^[A-Za-z][A-Za-z0-9_]{0,63}$/
export const GAME_TITLE_MAX_LENGTH = 120
export const GAME_DESCRIPTION_MAX_LENGTH = 500
export const GAME_THUMBNAIL_MAX_BYTES = 5 * 1024 * 1024
export const GAME_THUMBNAIL_ACCEPT = 'image/jpeg,image/png,image/webp'
const GAME_THUMBNAIL_TYPES = GAME_THUMBNAIL_ACCEPT.split(',')

export const GAME_ID_HINT =
  'Must match the game in the headset build exactly. Start with a letter; letters, digits and underscores, up to 64.'
export const GAME_ID_INVALID =
  'Start with a letter, then use only letters, digits and underscores (64 at most)'
export const GAME_THUMBNAIL_INVALID =
  'The thumbnail must be a JPEG, PNG or WebP image up to 5 MB'

export const isValidGameId = (value: string) => GAME_ID_PATTERN.test(value)

/** Null when the file can be a Game thumbnail, else the reason it cannot. */
export function gameThumbnailProblem(
  file: Pick<File, 'type' | 'size'>,
): string | null {
  if (!GAME_THUMBNAIL_TYPES.includes(file.type)) return GAME_THUMBNAIL_INVALID
  if (file.size > GAME_THUMBNAIL_MAX_BYTES) return GAME_THUMBNAIL_INVALID
  return null
}

/** A file input's value. Refinements still run when nothing is chosen. */
const fileField = z.custom<File | undefined>(
  (value) => value === undefined || value instanceof File,
)

export const gameFormSchema = z
  .object({
    gameKey: z.string().trim(),
    title: z.string().trim(),
    description: z.string(),
    needsRoomScan: z.boolean(),
    thumbnail: fileField,
  })
  .superRefine(({ gameKey, title, description, thumbnail }, context) => {
    if (!isValidGameId(gameKey)) {
      context.addIssue({
        code: 'custom',
        path: ['gameKey'],
        message: gameKey === '' ? 'Enter the Game ID' : GAME_ID_INVALID,
      })
    }
    if (title === '') {
      context.addIssue({
        code: 'custom',
        path: ['title'],
        message: 'Enter a title',
      })
    } else if (title.length > GAME_TITLE_MAX_LENGTH) {
      context.addIssue({
        code: 'custom',
        path: ['title'],
        message: `The title can be ${GAME_TITLE_MAX_LENGTH} characters at most`,
      })
    }
    if (description.length > GAME_DESCRIPTION_MAX_LENGTH) {
      context.addIssue({
        code: 'custom',
        path: ['description'],
        message: `The description can be ${GAME_DESCRIPTION_MAX_LENGTH} characters at most`,
      })
    }
    if (thumbnail) {
      const problem = gameThumbnailProblem(thumbnail)
      if (problem) {
        context.addIssue({
          code: 'custom',
          path: ['thumbnail'],
          message: problem,
        })
      }
    }
  })

export type GameFormValues = z.input<typeof gameFormSchema>

export const GAME_FORM_DEFAULTS: GameFormValues = {
  gameKey: '',
  title: '',
  description: '',
  needsRoomScan: false,
  thumbnail: undefined,
}

export function gameFormValuesOf(row: {
  gameKey: string
  title: string
  description: string | null
  needsRoomScan: boolean
}): GameFormValues {
  return {
    gameKey: row.gameKey,
    title: row.title,
    description: row.description ?? '',
    needsRoomScan: row.needsRoomScan,
    thumbnail: undefined,
  }
}
