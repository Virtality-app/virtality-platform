import { ORPCError } from '@orpc/server'
import { z } from 'zod/v4'
import { authed } from '../middleware/auth.ts'
import { adminAuthed } from '../middleware/admin.ts'
import {
  GAME_DESCRIPTION_MAX_LENGTH,
  GAME_TITLE_MAX_LENGTH,
  GameCatalogError,
  createGame,
  deleteGame,
  getGame,
  listGameCatalog,
  listPublishedGames,
  publishGame,
  setGameThumbnail,
  unpublishGame,
  updateGame,
  type GamePrisma,
  type GameS3,
} from './game-service.ts'
import { createImmersiveVideoS3 } from './immersive-video-s3.ts'

const idInput = z.object({ id: z.string().min(1) })

const createInput = z.object({
  gameKey: z.string().min(1),
  title: z.string().min(1).max(GAME_TITLE_MAX_LENGTH),
  description: z
    .string()
    .max(GAME_DESCRIPTION_MAX_LENGTH)
    .nullable()
    .optional(),
  needsRoomScan: z.boolean().optional(),
})

const updateInput = z.object({
  id: z.string().min(1),
  gameKey: z.string().min(1).optional(),
  title: z.string().min(1).max(GAME_TITLE_MAX_LENGTH).optional(),
  description: z
    .string()
    .max(GAME_DESCRIPTION_MAX_LENGTH)
    .nullable()
    .optional(),
  needsRoomScan: z.boolean().optional(),
})

const thumbnailInput = z.object({
  id: z.string().min(1),
  file: z.instanceof(File),
})

async function withGameErrors<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run()
  } catch (error) {
    if (error instanceof GameCatalogError) {
      throw new ORPCError(
        error.code === 'NOT_FOUND'
          ? 'NOT_FOUND'
          : error.code === 'GAME_ID_TAKEN'
            ? 'CONFLICT'
            : 'BAD_REQUEST',
        { message: error.message, data: { code: error.code } },
      )
    }
    throw error
  }
}

function depsFromContext(context: {
  prisma: GamePrisma
  s3: Parameters<typeof createImmersiveVideoS3>[0]
}): { prisma: GamePrisma; s3: GameS3 } {
  return { prisma: context.prisma, s3: createImmersiveVideoS3(context.s3) }
}

/** Published games, for the console's Session Picker and Games mode. */
const list = authed
  .route({ path: '/game/list', method: 'GET' })
  .handler(async ({ context }) => ({
    games: await listPublishedGames(context.prisma),
  }))

const listCatalog = adminAuthed
  .route({ path: '/game/list-catalog', method: 'GET' })
  .handler(async ({ context }) =>
    withGameErrors(() => listGameCatalog({ prisma: context.prisma })),
  )

const get = adminAuthed
  .route({ path: '/game/get', method: 'GET' })
  .input(idInput)
  .handler(async ({ context, input }) =>
    withGameErrors(() => getGame({ prisma: context.prisma }, input.id)),
  )

const create = adminAuthed
  .route({ path: '/game/create', method: 'POST' })
  .input(createInput)
  .handler(async ({ context, input }) =>
    withGameErrors(() => createGame({ prisma: context.prisma }, input)),
  )

const update = adminAuthed
  .route({ path: '/game/update', method: 'POST' })
  .input(updateInput)
  .handler(async ({ context, input }) =>
    withGameErrors(() => updateGame({ prisma: context.prisma }, input)),
  )

const setThumbnail = adminAuthed
  .route({ path: '/game/set-thumbnail', method: 'POST' })
  .input(thumbnailInput)
  .handler(async ({ context, input }) =>
    withGameErrors(() => setGameThumbnail(depsFromContext(context), input)),
  )

const publish = adminAuthed
  .route({ path: '/game/publish', method: 'POST' })
  .input(idInput)
  .handler(async ({ context, input }) =>
    withGameErrors(() => publishGame({ prisma: context.prisma }, input.id)),
  )

const unpublish = adminAuthed
  .route({ path: '/game/unpublish', method: 'POST' })
  .input(idInput)
  .handler(async ({ context, input }) =>
    withGameErrors(() => unpublishGame({ prisma: context.prisma }, input.id)),
  )

const remove = adminAuthed
  .route({ path: '/game/delete', method: 'DELETE' })
  .input(idInput)
  .handler(async ({ context, input }) =>
    withGameErrors(() => deleteGame(depsFromContext(context), input.id)),
  )

export const game = {
  list,
  listCatalog,
  get,
  create,
  update,
  setThumbnail,
  publish,
  unpublish,
  delete: remove,
}
