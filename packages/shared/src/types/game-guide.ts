import { z } from 'zod'

/**
 * Game Guide slots. Code owns them: each one is a place in the console that
 * plays a guide video, and staff only choose each slot's video in Adminboard.
 * Add a slot here when the console gets a new place to show one.
 */
export const GAME_GUIDE_SLOTS = ['roomScan'] as const

export type GameGuideSlot = (typeof GAME_GUIDE_SLOTS)[number]

/** Staff-facing name of each slot, in Adminboard and bucket references. */
export const GAME_GUIDE_SLOT_TITLES: Record<GameGuideSlot, string> = {
  roomScan: 'Room scan',
}

export const gameGuideSlotSchema = z.enum(GAME_GUIDE_SLOTS)

export const gameGuideSlotInputSchema = z.object({
  slot: gameGuideSlotSchema,
})

export const assignGameGuideInputSchema = z.object({
  slot: gameGuideSlotSchema,
  objectKey: z.string().min(1),
})

export type AssignGameGuideInput = z.infer<typeof assignGameGuideInputSchema>

/** One slot and its video; `objectKey` and `cdnUrl` are null until one is chosen. */
export type GameGuideItem = {
  slot: GameGuideSlot
  objectKey: string | null
  cdnUrl: string | null
  updatedAt: Date | null
}
