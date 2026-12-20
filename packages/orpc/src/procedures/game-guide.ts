import { ORPCError } from '@orpc/server'
import type { PrismaClient } from '@virtality/db'
import {
  changeGameGuideVideoInputSchema,
  createGameGuideInputSchema,
  gameGuideKeyInputSchema,
} from '@virtality/shared/types'
import {
  changeGameGuideVideo,
  createGameGuide,
  getGameGuide,
  GameGuideError,
  listGameGuides,
  removeGameGuide,
  type GameGuideStore,
} from '@virtality/shared/utils'
import { adminAuthed } from '../middleware/admin.ts'
import { authed } from '../middleware/auth.ts'

function createPrismaGameGuideStore(prisma: PrismaClient): GameGuideStore {
  return {
    findAll: () => prisma.gameGuide.findMany(),
    find: (guideKey) => prisma.gameGuide.findUnique({ where: { guideKey } }),
    create: (data) => prisma.gameGuide.create({ data }),
    updateVideo: (guideKey, objectKey) =>
      prisma.gameGuide.update({ where: { guideKey }, data: { objectKey } }),
    remove: async (guideKey) => {
      await prisma.gameGuide.deleteMany({ where: { guideKey } })
    },
  }
}

const ERROR_STATUS = {
  INVALID_VIDEO: 'BAD_REQUEST',
  GUIDE_ID_TAKEN: 'CONFLICT',
  GUIDE_NOT_FOUND: 'NOT_FOUND',
} as const

async function withGameGuideStore<T>(
  prisma: PrismaClient,
  run: (store: GameGuideStore) => Promise<T>,
): Promise<T> {
  try {
    return await run(createPrismaGameGuideStore(prisma))
  } catch (error) {
    if (error instanceof GameGuideError) {
      throw new ORPCError(ERROR_STATUS[error.code], {
        message: error.message,
        data: { code: error.code },
      })
    }
    throw error
  }
}

/** Every guide, for Adminboard's Guides tab. */
const list = adminAuthed
  .route({ path: '/game-guide/list', method: 'GET' })
  .handler(({ context }) =>
    withGameGuideStore(context.prisma, (store) => listGameGuides(store)),
  )

/** One guide by Guide ID, for the console. Null when there is none. */
const get = authed
  .route({ path: '/game-guide/get', method: 'GET' })
  .input(gameGuideKeyInputSchema)
  .handler(({ context, input }) =>
    withGameGuideStore(context.prisma, (store) =>
      getGameGuide(store, input.guideKey),
    ),
  )

const create = adminAuthed
  .route({ path: '/game-guide/create', method: 'POST' })
  .input(createGameGuideInputSchema)
  .handler(({ context, input }) =>
    withGameGuideStore(context.prisma, (store) =>
      createGameGuide(store, input),
    ),
  )

const changeVideo = adminAuthed
  .route({ path: '/game-guide/change-video', method: 'POST' })
  .input(changeGameGuideVideoInputSchema)
  .handler(({ context, input }) =>
    withGameGuideStore(context.prisma, (store) =>
      changeGameGuideVideo(store, input),
    ),
  )

/** Deletes the guide. Its Bucket Object stays in storage. */
const remove = adminAuthed
  .route({ path: '/game-guide/remove', method: 'POST' })
  .input(gameGuideKeyInputSchema)
  .handler(({ context, input }) =>
    withGameGuideStore(context.prisma, (store) =>
      removeGameGuide(store, input.guideKey),
    ),
  )

export const gameGuide = { list, get, create, changeVideo, remove }
