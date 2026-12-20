import type {
  ChangeGameGuideVideoInput,
  CreateGameGuideInput,
  GameGuideItem,
} from '../../types/game-guide.ts'
import { bucketCdnUrl, validateBucketObjectKey } from './bucket.ts'

export type GameGuideRecord = {
  guideKey: string
  title: string
  objectKey: string
  createdAt: Date
  updatedAt: Date
}

export type GameGuideStore = {
  findAll: () => Promise<GameGuideRecord[]>
  find: (guideKey: string) => Promise<GameGuideRecord | null>
  create: (record: {
    guideKey: string
    title: string
    objectKey: string
  }) => Promise<GameGuideRecord>
  updateVideo: (guideKey: string, objectKey: string) => Promise<GameGuideRecord>
  /** Deletes the guide, if it exists. Never touches the Bucket Object. */
  remove: (guideKey: string) => Promise<void>
}

export type GameGuideErrorCode =
  | 'INVALID_VIDEO'
  | 'GUIDE_ID_TAKEN'
  | 'GUIDE_NOT_FOUND'

export class GameGuideError extends Error {
  constructor(
    readonly code: GameGuideErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'GameGuideError'
  }
}

function normalizeGameGuideObjectKey(objectKey: string): string {
  const trimmed = objectKey.trim()
  const objectKeyError = validateBucketObjectKey(trimmed)
  if (objectKeyError) throw new GameGuideError('INVALID_VIDEO', objectKeyError)
  if (!trimmed.toLowerCase().endsWith('.mp4')) {
    throw new GameGuideError(
      'INVALID_VIDEO',
      'A guide video must be an MP4 file.',
    )
  }
  return trimmed
}

function toItem(record: GameGuideRecord): GameGuideItem {
  return {
    guideKey: record.guideKey,
    title: record.title,
    objectKey: record.objectKey,
    cdnUrl: bucketCdnUrl(record.objectKey),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  }
}

/** Every guide, by name. */
export async function listGameGuides(
  store: GameGuideStore,
): Promise<GameGuideItem[]> {
  const records = await store.findAll()
  return records.map(toItem).sort((a, b) => a.title.localeCompare(b.title))
}

/** The guide with this Guide ID, or null when there is none. */
export async function getGameGuide(
  store: GameGuideStore,
  guideKey: string,
): Promise<GameGuideItem | null> {
  const record = await store.find(guideKey)
  return record ? toItem(record) : null
}

export async function createGameGuide(
  store: GameGuideStore,
  input: CreateGameGuideInput,
): Promise<GameGuideItem> {
  const objectKey = normalizeGameGuideObjectKey(input.objectKey)
  if (await store.find(input.guideKey)) {
    throw new GameGuideError(
      'GUIDE_ID_TAKEN',
      `A guide with the Guide ID ${input.guideKey} already exists.`,
    )
  }
  return toItem(
    await store.create({
      guideKey: input.guideKey,
      title: input.title,
      objectKey,
    }),
  )
}

export async function changeGameGuideVideo(
  store: GameGuideStore,
  input: ChangeGameGuideVideoInput,
): Promise<GameGuideItem> {
  const objectKey = normalizeGameGuideObjectKey(input.objectKey)
  if (!(await store.find(input.guideKey))) {
    throw new GameGuideError('GUIDE_NOT_FOUND', 'That guide no longer exists.')
  }
  return toItem(await store.updateVideo(input.guideKey, objectKey))
}

/** Deletes the guide. Its Bucket Object stays in storage. */
export async function removeGameGuide(
  store: GameGuideStore,
  guideKey: string,
): Promise<void> {
  await store.remove(guideKey)
}
