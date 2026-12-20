import { z } from 'zod/v4'
import type { GameGuideSlot } from '@virtality/shared/types'

/** Where an uploaded guide video goes in the Bucket. */
export const GAME_GUIDE_UPLOAD_PREFIX = 'guides'

/** Where each slot's video plays in the console, for staff. */
export const GAME_GUIDE_SLOT_PLACEMENT: Record<GameGuideSlot, string> = {
  roomScan:
    "Plays in the console's room scan tour, after the physio presses Scan room, to show how to scan the space in the headset.",
}

/**
 * Choose a guide video: the MP4's Bucket key, plus a file staged for upload.
 * The file is checked when Upload is pressed, not on Save.
 */
export const assignGameGuideFormSchema = z.object({
  objectKey: z.string().min(1, { error: 'Pick or upload an MP4' }),
  file: z.custom<File>((value) => value instanceof File).optional(),
})

export type AssignGameGuideFormValues = z.input<
  typeof assignGameGuideFormSchema
>

export const ASSIGN_GAME_GUIDE_DEFAULTS: AssignGameGuideFormValues = {
  objectKey: '',
  file: undefined,
}
