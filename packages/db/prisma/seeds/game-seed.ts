import type { PrismaClient } from '../../src/client.ts'

/**
 * The first Game, so local dev has one to load. Published without a
 * thumbnail: staff add one in Adminboard, but a seeded row skips that gate.
 */
export const PLANK_OBJECT_CATCHER_SEED = {
  gameKey: 'PlankObjectCatcher',
  title: 'Plank Object Catcher',
  description:
    'Hold a plank and move cubes into the scoring zone with each hand while clearing bombs.',
  needsRoomScan: true,
} as const

export async function seedGames(prisma: Pick<PrismaClient, 'game'>) {
  const now = new Date()
  await prisma.game.upsert({
    where: { gameKey: PLANK_OBJECT_CATCHER_SEED.gameKey },
    update: {},
    create: {
      ...PLANK_OBJECT_CATCHER_SEED,
      state: 'Published',
      firstPublishedAt: now,
      publishedAt: now,
    },
  })
}
