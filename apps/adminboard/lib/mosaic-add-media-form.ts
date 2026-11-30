import type { MosaicMediaKind } from '@virtality/shared/types'
import { z } from 'zod/v4'

/**
 * Add media to the Mosaic tray: every picked or uploaded item needs alt
 * text. The upload folder and files are checked when Upload is pressed.
 */
export const mosaicAddMediaFormSchema = z.object({
  items: z
    .array(
      z.object({
        objectKey: z.string(),
        mediaKind: z.custom<MosaicMediaKind>(),
        alt: z
          .string()
          .trim()
          .min(1, { error: 'Describe this media for screen readers' }),
      }),
    )
    .min(1, { error: 'Pick or upload media first' }),
  targetPrefix: z.string(),
  files: z.array(z.custom<File>((value) => value instanceof File)),
})

export type MosaicAddMediaFormValues = z.input<typeof mosaicAddMediaFormSchema>

export const MOSAIC_ADD_MEDIA_DEFAULTS: MosaicAddMediaFormValues = {
  items: [],
  targetPrefix: '',
  files: [],
}
