import {
  GAME_GUIDE_SLOTS,
  type AssignGameGuideInput,
  type GameGuideItem,
  type GameGuideSlot,
} from '../../types/game-guide.ts'
import { bucketCdnUrl, validateBucketObjectKey } from './bucket.ts'

export type GameGuideRecord = {
  slot: string
  objectKey: string
  createdAt: Date
  updatedAt: Date
}

export type GameGuideStore = {
  findAll: () => Promise<GameGuideRecord[]>
  find: (slot: GameGuideSlot) => Promise<GameGuideRecord | null>
  upsert: (slot: GameGuideSlot, objectKey: string) => Promise<GameGuideRecord>
  /** Deletes the slot's row, if any. Never touches the Bucket Object. */
  remove: (slot: GameGuideSlot) => Promise<void>
}

export class GameGuideValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'GameGuideValidationError'
  }
}

function normalizeGameGuideObjectKey(objectKey: string): string {
  const trimmed = objectKey.trim()
  const objectKeyError = validateBucketObjectKey(trimmed)
  if (objectKeyError) throw new GameGuideValidationError(objectKeyError)
  if (!trimmed.toLowerCase().endsWith('.mp4')) {
    throw new GameGuideValidationError('A guide video must be an MP4 file.')
  }
  return trimmed
}

function toItem(
  slot: GameGuideSlot,
  record: GameGuideRecord | null,
): GameGuideItem {
  return {
    slot,
    objectKey: record?.objectKey ?? null,
    cdnUrl: record ? bucketCdnUrl(record.objectKey) : null,
    updatedAt: record?.updatedAt ?? null,
  }
}

/** Every slot, in code order, with its video when one is chosen. */
export async function listGameGuides(
  store: GameGuideStore,
): Promise<GameGuideItem[]> {
  const records = await store.findAll()
  return GAME_GUIDE_SLOTS.map((slot) =>
    toItem(slot, records.find((record) => record.slot === slot) ?? null),
  )
}

export async function getGameGuide(
  store: GameGuideStore,
  slot: GameGuideSlot,
): Promise<GameGuideItem> {
  return toItem(slot, await store.find(slot))
}

export async function assignGameGuide(
  store: GameGuideStore,
  input: AssignGameGuideInput,
): Promise<GameGuideItem> {
  const objectKey = normalizeGameGuideObjectKey(input.objectKey)
  return toItem(input.slot, await store.upsert(input.slot, objectKey))
}

export async function clearGameGuide(
  store: GameGuideStore,
  slot: GameGuideSlot,
): Promise<GameGuideItem> {
  await store.remove(slot)
  return toItem(slot, null)
}
