import { z } from 'zod/v4'
import { GAME_GUIDE_SLOTS, type GameGuideSlot } from '@virtality/shared/types'

/** Where an uploaded guide video goes in the Bucket. */
export const GAME_GUIDE_UPLOAD_PREFIX = 'guides'

/** Where each guide's video plays in the console, for staff. */
export const GAME_GUIDE_SLOT_PLACEMENT: Record<GameGuideSlot, string> = {
  roomScan: "The console's room scan tour, after the physio presses Scan room.",
}

const isGameGuideSlot = (value: string): value is GameGuideSlot =>
  (GAME_GUIDE_SLOTS as readonly string[]).includes(value)

/**
 * Add or change a guide's video: which guide, the MP4's Bucket key, plus a
 * file staged for upload. The file is checked when Upload is pressed.
 */
export const assignGameGuideFormSchema = z.object({
  slot: z.string().refine(isGameGuideSlot, { error: 'Choose a guide' }),
  objectKey: z.string().min(1, { error: 'Pick or upload an MP4' }),
  file: z.custom<File>((value) => value instanceof File).optional(),
})

export type AssignGameGuideFormValues = z.input<
  typeof assignGameGuideFormSchema
>

export const assignGameGuideDefaults = (
  slot?: GameGuideSlot,
): AssignGameGuideFormValues => ({
  slot: slot ?? '',
  objectKey: '',
  file: undefined,
})
