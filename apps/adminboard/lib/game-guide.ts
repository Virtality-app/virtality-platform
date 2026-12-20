import { z } from 'zod/v4'
import {
  GAME_GUIDE_KEY_HINT,
  GAME_GUIDE_KEY_PATTERN,
} from '@virtality/shared/types'

/** Where an uploaded guide video goes in the Bucket. */
export const GAME_GUIDE_UPLOAD_PREFIX = 'guides'

/** The video part of both guide forms; the file is checked on Upload. */
const videoFields = {
  objectKey: z.string().min(1, { error: 'Pick or upload an MP4' }),
  file: z.custom<File>((value) => value instanceof File).optional(),
}

export type GameGuideVideoValues = {
  objectKey: string
  file?: File
}

/** Add video: a new guide, its Guide ID and its MP4. */
export const addGameGuideFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { error: 'Enter a name' })
    .max(120, { error: 'A name is at most 120 characters' }),
  guideKey: z
    .string()
    .trim()
    .min(1, { error: 'Enter a Guide ID' })
    .max(64, { error: 'A Guide ID is at most 64 characters' })
    .regex(GAME_GUIDE_KEY_PATTERN, { error: GAME_GUIDE_KEY_HINT }),
  ...videoFields,
})

export type AddGameGuideFormValues = z.input<typeof addGameGuideFormSchema>

export const ADD_GAME_GUIDE_DEFAULTS: AddGameGuideFormValues = {
  title: '',
  guideKey: '',
  objectKey: '',
  file: undefined,
}

/** Change video: another MP4 for a guide. */
export const changeGameGuideVideoFormSchema = z.object(videoFields)

export type ChangeGameGuideVideoFormValues = z.input<
  typeof changeGameGuideVideoFormSchema
>

export const CHANGE_GAME_GUIDE_VIDEO_DEFAULTS: ChangeGameGuideVideoFormValues =
  { objectKey: '', file: undefined }
