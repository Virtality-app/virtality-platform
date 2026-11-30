import { z } from 'zod/v4'
import {
  DEFAULT_IMMERSIVE_VIDEO_FILE_KIND,
  IMMERSIVE_VIDEO_FILE_KINDS,
  IMMERSIVE_VIDEO_ID_INVALID,
  immersiveVideoFileKindSpec,
  isAllowedImmersiveVideoFilename,
  isValidImmersiveVideoId,
  type ImmersiveVideoFileKind,
} from './immersive-video-file-kind'

/** A file input's value. Refinements still run when nothing is chosen. */
const fileField = z.custom<File | undefined>(
  (value) => value === undefined || value instanceof File,
)

/**
 * Pick a file for an Immersive Video. The file must match the chosen kind;
 * a Video ID, when typed, must be a valid one. Blank keeps the generated ID.
 */
export const immersiveVideoFileFormSchema = z
  .object({
    videoId: z.string().trim(),
    kind: z.enum(IMMERSIVE_VIDEO_FILE_KINDS as [ImmersiveVideoFileKind]),
    file: fileField,
  })
  .superRefine(({ videoId, kind, file }, context) => {
    if (videoId !== '' && !isValidImmersiveVideoId(videoId)) {
      context.addIssue({
        code: 'custom',
        path: ['videoId'],
        message: IMMERSIVE_VIDEO_ID_INVALID,
      })
    }
    if (!file) {
      context.addIssue({
        code: 'custom',
        path: ['file'],
        message: 'Choose a file to upload',
      })
    } else if (!isAllowedImmersiveVideoFilename(file.name, kind)) {
      context.addIssue({
        code: 'custom',
        path: ['file'],
        message: immersiveVideoFileKindSpec(kind).unsupported,
      })
    }
  })

export type ImmersiveVideoFileFormValues = z.input<
  typeof immersiveVideoFileFormSchema
>

export const IMMERSIVE_VIDEO_FILE_DEFAULTS: ImmersiveVideoFileFormValues = {
  videoId: '',
  kind: DEFAULT_IMMERSIVE_VIDEO_FILE_KIND,
  file: undefined,
}

/** The Addressables catalog and its hash, uploaded together. */
export const addressablesCatalogFormSchema = z.object({
  catalog: fileField
    .refine((file) => file !== undefined, { error: 'Choose the catalog file' })
    .refine((file) => !file || /\.(bin|json)$/i.test(file.name), {
      error: 'The catalog is a .bin or .json file',
    }),
  hash: fileField
    .refine((file) => file !== undefined, { error: 'Choose the .hash file' })
    .refine((file) => !file || /\.hash$/i.test(file.name), {
      error: 'The hash is a .hash file',
    }),
})

export type AddressablesCatalogFormValues = z.input<
  typeof addressablesCatalogFormSchema
>

/** Title, activity and description, saved as they change. */
export type ImmersiveVideoDetailsValues = {
  title: string
  activity: 'CYCLING' | 'WALKING'
  description: string
}
