import { ORPCError } from '@orpc/server'
import type { PrismaClient } from '@virtality/db'
import {
  assignGameGuideInputSchema,
  gameGuideSlotInputSchema,
} from '@virtality/shared/types'
import {
  assignGameGuide,
  clearGameGuide,
  getGameGuide,
  GameGuideValidationError,
  listGameGuides,
  type GameGuideStore,
} from '@virtality/shared/utils'
import { adminAuthed } from '../middleware/admin.ts'
import { authed } from '../middleware/auth.ts'

function createPrismaGameGuideStore(prisma: PrismaClient): GameGuideStore {
  return {
    findAll: () => prisma.gameGuide.findMany(),
    find: (slot) => prisma.gameGuide.findUnique({ where: { slot } }),
    upsert: (slot, objectKey) =>
      prisma.gameGuide.upsert({
        where: { slot },
        create: { slot, objectKey },
        update: { objectKey },
      }),
    remove: async (slot) => {
      await prisma.gameGuide.deleteMany({ where: { slot } })
    },
  }
}

async function withGameGuideStore<T>(
  prisma: PrismaClient,
  run: (store: GameGuideStore) => Promise<T>,
): Promise<T> {
  try {
    return await run(createPrismaGameGuideStore(prisma))
  } catch (error) {
    if (error instanceof GameGuideValidationError) {
      throw new ORPCError('BAD_REQUEST', { message: error.message })
    }
    throw error
  }
}

/** Every slot and its video, for Adminboard's Game guides page. */
const list = adminAuthed
  .route({ path: '/game-guide/list', method: 'GET' })
  .handler(({ context }) =>
    withGameGuideStore(context.prisma, (store) => listGameGuides(store)),
  )

/** One slot's video, for the console. `cdnUrl` is null when none is chosen. */
const get = authed
  .route({ path: '/game-guide/get', method: 'GET' })
  .input(gameGuideSlotInputSchema)
  .handler(({ context, input }) =>
    withGameGuideStore(context.prisma, (store) =>
      getGameGuide(store, input.slot),
    ),
  )

const assign = adminAuthed
  .route({ path: '/game-guide/assign', method: 'POST' })
  .input(assignGameGuideInputSchema)
  .handler(({ context, input }) =>
    withGameGuideStore(context.prisma, (store) =>
      assignGameGuide(store, input),
    ),
  )

/** Empties the slot. The Bucket Object stays in storage. */
const clear = adminAuthed
  .route({ path: '/game-guide/clear', method: 'POST' })
  .input(gameGuideSlotInputSchema)
  .handler(({ context, input }) =>
    withGameGuideStore(context.prisma, (store) =>
      clearGameGuide(store, input.slot),
    ),
  )

export const gameGuide = { list, get, assign, clear }
