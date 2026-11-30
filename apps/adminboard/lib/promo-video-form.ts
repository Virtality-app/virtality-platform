import { z } from 'zod/v4'

/**
 * Assign promo video: the MP4's Bucket key, plus a file staged for upload.
 * The file is checked when Upload is pressed, not on Save.
 */
export const assignPromoVideoFormSchema = z.object({
  objectKey: z.string().min(1, { error: 'Pick or upload an MP4' }),
  file: z.custom<File>((value) => value instanceof File).optional(),
})

export type AssignPromoVideoFormValues = z.input<
  typeof assignPromoVideoFormSchema
>

export const ASSIGN_PROMO_VIDEO_DEFAULTS: AssignPromoVideoFormValues = {
  objectKey: '',
  file: undefined,
}
