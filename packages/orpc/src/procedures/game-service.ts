import type { PrismaClient } from '@virtality/db'
import { bucketCdnUrl, generateUUID } from '@virtality/shared/utils'
import type { ImmersiveVideoS3 } from './immersive-video-s3.ts'

export type GameState = 'Draft' | 'Published' | 'Unpublished'

/**
 * The Game ID is the identifier the headset build uses (`PlankObjectCatcher`),
 * so it is a code identifier, not free text.
 */
export const GAME_ID_PATTERN = /^[A-Za-z][A-Za-z0-9_]{0,63}$/
export const GAME_TITLE_MAX_LENGTH = 120
export const GAME_DESCRIPTION_MAX_LENGTH = 500
export const GAME_THUMBNAIL_MAX_BYTES = 5 * 1024 * 1024
const GAME_THUMBNAIL_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

export type GameCatalogErrorCode =
  | 'NOT_FOUND'
  | 'INVALID_GAME_ID'
  | 'GAME_ID_TAKEN'
  | 'GAME_ID_FIXED'
  | 'TITLE_REQUIRED'
  | 'TITLE_TOO_LONG'
  | 'DESCRIPTION_TOO_LONG'
  | 'INVALID_THUMBNAIL'
  | 'NOT_PUBLISHABLE'
  | 'NOT_PUBLISHED'
  | 'PUBLISH_PRECONDITIONS'

const MESSAGES: Record<GameCatalogErrorCode, string> = {
  NOT_FOUND: 'Game not found',
  INVALID_GAME_ID:
    'The Game ID must start with a letter and use only letters, digits and underscores (64 characters at most)',
  GAME_ID_TAKEN: 'Another game already has this Game ID',
  GAME_ID_FIXED: 'The Game ID cannot change once the game has been published',
  TITLE_REQUIRED: 'A game needs a title',
  TITLE_TOO_LONG: `The title can be ${GAME_TITLE_MAX_LENGTH} characters at most`,
  DESCRIPTION_TOO_LONG: `The description can be ${GAME_DESCRIPTION_MAX_LENGTH} characters at most`,
  INVALID_THUMBNAIL:
    'The thumbnail must be a JPEG, PNG or WebP image up to 5 MB',
  NOT_PUBLISHABLE: 'Only a draft or unpublished game can be published',
  NOT_PUBLISHED: 'Only a published game can be unpublished',
  PUBLISH_PRECONDITIONS: 'A game needs a title and a thumbnail to be published',
}

export class GameCatalogError extends Error {
  constructor(readonly code: GameCatalogErrorCode) {
    super(MESSAGES[code])
    this.name = 'GameCatalogError'
  }
}

export type GameRecord = {
  id: string
  gameKey: string
  title: string
  description: string | null
  thumbnailKey: string | null
  needsRoomScan: boolean
  state: GameState
  firstPublishedAt: Date | null
  publishedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

export type GameAdminRow = {
  id: string
  /** The Game ID. */
  gameKey: string
  title: string
  description: string | null
  thumbnailUrl: string | null
  needsRoomScan: boolean
  state: GameState
  /** True once the game has been published: the Game ID can no longer change. */
  gameIdFixed: boolean
  firstPublishedAt: Date | null
  publishedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

export type GameConsoleListItem = {
  id: string
  /** The Game ID the headset loads. */
  gameKey: string
  title: string
  description: string | null
  needsRoomScan: boolean
  thumbnailUrl: string | null
}

export type GamePrisma = Pick<PrismaClient, 'game'>
export type GameS3 = Pick<ImmersiveVideoS3, 'putObject' | 'deleteObject'>

type ServiceDeps = { prisma: GamePrisma; s3: GameS3 }

export function toGameAdminRow(row: GameRecord): GameAdminRow {
  return {
    id: row.id,
    gameKey: row.gameKey,
    title: row.title,
    description: row.description,
    thumbnailUrl: row.thumbnailKey ? bucketCdnUrl(row.thumbnailKey) : null,
    needsRoomScan: row.needsRoomScan,
    state: row.state,
    gameIdFixed: row.firstPublishedAt !== null,
    firstPublishedAt: row.firstPublishedAt,
    publishedAt: row.publishedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

async function loadGame(prisma: GamePrisma, id: string): Promise<GameRecord> {
  const row = await prisma.game.findUnique({ where: { id } })
  if (!row) throw new GameCatalogError('NOT_FOUND')
  return row
}

function assertTitle(title: string) {
  if (title.trim().length === 0) throw new GameCatalogError('TITLE_REQUIRED')
  if (title.length > GAME_TITLE_MAX_LENGTH) {
    throw new GameCatalogError('TITLE_TOO_LONG')
  }
}

function assertDescription(description: string | null | undefined) {
  if (description && description.length > GAME_DESCRIPTION_MAX_LENGTH) {
    throw new GameCatalogError('DESCRIPTION_TOO_LONG')
  }
}

async function assertGameIdFree(
  prisma: GamePrisma,
  gameKey: string,
  exceptId?: string,
) {
  if (!GAME_ID_PATTERN.test(gameKey)) {
    throw new GameCatalogError('INVALID_GAME_ID')
  }
  const taken = await prisma.game.findUnique({ where: { gameKey } })
  if (taken && taken.id !== exceptId) {
    throw new GameCatalogError('GAME_ID_TAKEN')
  }
}

export async function listGameCatalog(
  deps: Pick<ServiceDeps, 'prisma'>,
): Promise<GameAdminRow[]> {
  const rows = await deps.prisma.game.findMany({
    orderBy: { updatedAt: 'desc' },
  })
  return rows.map(toGameAdminRow)
}

export async function listPublishedGames(
  prisma: GamePrisma,
): Promise<GameConsoleListItem[]> {
  const rows = await prisma.game.findMany({
    where: { state: 'Published' },
    orderBy: { title: 'asc' },
  })
  return rows.map((row) => ({
    id: row.id,
    gameKey: row.gameKey,
    title: row.title,
    description: row.description,
    needsRoomScan: row.needsRoomScan,
    thumbnailUrl: row.thumbnailKey ? bucketCdnUrl(row.thumbnailKey) : null,
  }))
}

export async function getGame(
  deps: Pick<ServiceDeps, 'prisma'>,
  id: string,
): Promise<GameAdminRow> {
  return toGameAdminRow(await loadGame(deps.prisma, id))
}

export async function createGame(
  deps: Pick<ServiceDeps, 'prisma'>,
  input: {
    gameKey: string
    title: string
    description?: string | null
    needsRoomScan?: boolean
  },
): Promise<GameAdminRow> {
  assertTitle(input.title)
  assertDescription(input.description)
  await assertGameIdFree(deps.prisma, input.gameKey)
  const row = await deps.prisma.game.create({
    data: {
      gameKey: input.gameKey,
      title: input.title.trim(),
      description: input.description || null,
      needsRoomScan: input.needsRoomScan ?? false,
      state: 'Draft',
    },
  })
  return toGameAdminRow(row)
}

export async function updateGame(
  deps: Pick<ServiceDeps, 'prisma'>,
  input: {
    id: string
    gameKey?: string
    title?: string
    description?: string | null
    needsRoomScan?: boolean
  },
): Promise<GameAdminRow> {
  const row = await loadGame(deps.prisma, input.id)

  if (input.title !== undefined) assertTitle(input.title)
  assertDescription(input.description)

  if (input.gameKey !== undefined && input.gameKey !== row.gameKey) {
    // Headsets, console links and session history all name the game by it.
    if (row.firstPublishedAt !== null) {
      throw new GameCatalogError('GAME_ID_FIXED')
    }
    await assertGameIdFree(deps.prisma, input.gameKey, row.id)
  }

  const updated = await deps.prisma.game.update({
    where: { id: row.id },
    data: {
      ...(input.gameKey !== undefined ? { gameKey: input.gameKey } : {}),
      ...(input.title !== undefined ? { title: input.title.trim() } : {}),
      ...(input.description !== undefined
        ? { description: input.description || null }
        : {}),
      ...(input.needsRoomScan !== undefined
        ? { needsRoomScan: input.needsRoomScan }
        : {}),
    },
  })
  return toGameAdminRow(updated)
}

export async function setGameThumbnail(
  deps: ServiceDeps,
  input: { id: string; file: File },
): Promise<{ thumbnailKey: string; thumbnailUrl: string }> {
  const row = await loadGame(deps.prisma, input.id)
  const extension = GAME_THUMBNAIL_TYPES[input.file.type]
  if (!extension || input.file.size > GAME_THUMBNAIL_MAX_BYTES) {
    throw new GameCatalogError('INVALID_THUMBNAIL')
  }

  const thumbnailKey = `games/${row.id}/thumbnail-${generateUUID()}.${extension}`
  await deps.s3.putObject({
    key: thumbnailKey,
    body: Buffer.from(await input.file.arrayBuffer()),
    contentType: input.file.type,
  })
  await deps.prisma.game.update({
    where: { id: row.id },
    data: { thumbnailKey },
  })
  if (row.thumbnailKey) {
    await deps.s3.deleteObject({ key: row.thumbnailKey })
  }
  return { thumbnailKey, thumbnailUrl: bucketCdnUrl(thumbnailKey) }
}

export async function publishGame(
  deps: Pick<ServiceDeps, 'prisma'>,
  id: string,
  now: Date = new Date(),
): Promise<GameAdminRow> {
  const row = await loadGame(deps.prisma, id)
  if (row.state === 'Published') throw new GameCatalogError('NOT_PUBLISHABLE')
  if (!row.title.trim() || !row.thumbnailKey) {
    throw new GameCatalogError('PUBLISH_PRECONDITIONS')
  }
  const updated = await deps.prisma.game.update({
    where: { id },
    data: {
      state: 'Published',
      publishedAt: now,
      firstPublishedAt: row.firstPublishedAt ?? now,
    },
  })
  return toGameAdminRow(updated)
}

export async function unpublishGame(
  deps: Pick<ServiceDeps, 'prisma'>,
  id: string,
): Promise<GameAdminRow> {
  const row = await loadGame(deps.prisma, id)
  if (row.state !== 'Published') throw new GameCatalogError('NOT_PUBLISHED')
  const updated = await deps.prisma.game.update({
    where: { id },
    data: { state: 'Unpublished' },
  })
  return toGameAdminRow(updated)
}

/**
 * Deletes the catalog row and its thumbnail. Game Sessions that played it keep
 * the title and Game ID they copied and lose only the link.
 */
export async function deleteGame(deps: ServiceDeps, id: string): Promise<void> {
  const row = await loadGame(deps.prisma, id)
  if (row.thumbnailKey) await deps.s3.deleteObject({ key: row.thumbnailKey })
  await deps.prisma.game.delete({ where: { id } })
}
