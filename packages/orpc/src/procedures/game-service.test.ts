import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  GameCatalogError,
  createGame,
  deleteGame,
  listPublishedGames,
  publishGame,
  setGameThumbnail,
  unpublishGame,
  updateGame,
  type GamePrisma,
  type GameRecord,
  type GameS3,
} from './game-service.ts'

const NOW = new Date('2026-12-10T12:00:00.000Z')

function row(overrides: Partial<GameRecord> = {}): GameRecord {
  return {
    id: 'game-1',
    gameKey: 'PlankObjectCatcher',
    title: 'Plank Object Catcher',
    description: null,
    thumbnailKey: 'games/game-1/thumbnail-a.jpg',
    needsRoomScan: true,
    state: 'Draft',
    firstPublishedAt: null,
    publishedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

function setup(initial: GameRecord | null = row()) {
  const rows = new Map<string, GameRecord>()
  if (initial) rows.set(initial.id, initial)

  const game = {
    findUnique: vi.fn(
      async ({ where }: { where: { id?: string; gameKey?: string } }) =>
        [...rows.values()].find((r) =>
          where.id ? r.id === where.id : r.gameKey === where.gameKey,
        ) ?? null,
    ),
    findMany: vi.fn(async ({ where }: { where?: { state?: string } } = {}) =>
      [...rows.values()].filter(
        (r) => !where?.state || r.state === where.state,
      ),
    ),
    create: vi.fn(async ({ data }: { data: Partial<GameRecord> }) => {
      const created = row({ id: 'game-new', thumbnailKey: null, ...data })
      rows.set(created.id, created)
      return created
    }),
    update: vi.fn(
      async ({
        where,
        data,
      }: {
        where: { id: string }
        data: Partial<GameRecord>
      }) => {
        const updated = { ...rows.get(where.id)!, ...data }
        rows.set(where.id, updated)
        return updated
      },
    ),
    delete: vi.fn(async ({ where }: { where: { id: string } }) => {
      rows.delete(where.id)
    }),
  }
  const s3 = {
    putObject: vi.fn(async () => {}),
    deleteObject: vi.fn(async () => {}),
  }
  return {
    rows,
    game,
    s3,
    deps: {
      prisma: { game } as unknown as GamePrisma,
      s3: s3 as unknown as GameS3,
    },
  }
}

const code = (c: string) => expect.objectContaining({ code: c })

beforeEach(() => {
  process.env.CDN_URL ??= 'https://cdn.example.test'
})

describe('createGame', () => {
  it('creates a draft with the Game ID the headset uses', async () => {
    const { deps, game } = setup(null)

    const created = await createGame(deps, {
      gameKey: 'PlankObjectCatcher',
      title: '  Plank Object Catcher ',
      needsRoomScan: true,
    })

    expect(game.create).toHaveBeenCalledWith({
      data: {
        gameKey: 'PlankObjectCatcher',
        title: 'Plank Object Catcher',
        description: null,
        needsRoomScan: true,
        state: 'Draft',
      },
    })
    expect(created.state).toBe('Draft')
    expect(created.gameIdFixed).toBe(false)
  })

  it.each(['', '1Game', 'has space', 'dash-ed', 'x'.repeat(65)])(
    'rejects the Game ID %j',
    async (gameKey) => {
      const { deps } = setup(null)
      await expect(createGame(deps, { gameKey, title: 'T' })).rejects.toEqual(
        code('INVALID_GAME_ID'),
      )
    },
  )

  it('rejects a Game ID another game has', async () => {
    const { deps } = setup()
    await expect(
      createGame(deps, { gameKey: 'PlankObjectCatcher', title: 'Other' }),
    ).rejects.toEqual(code('GAME_ID_TAKEN'))
  })

  it('rejects a blank title', async () => {
    const { deps } = setup(null)
    await expect(
      createGame(deps, { gameKey: 'Other', title: '   ' }),
    ).rejects.toEqual(code('TITLE_REQUIRED'))
  })
})

describe('updateGame', () => {
  it('lets the Game ID change while the game has never been published', async () => {
    const { deps } = setup(row({ state: 'Draft' }))
    const updated = await updateGame(deps, { id: 'game-1', gameKey: 'Renamed' })
    expect(updated.gameKey).toBe('Renamed')
  })

  it.each(['Published', 'Unpublished'] as const)(
    'fixes the Game ID once the game has been published (%s now)',
    async (state) => {
      const { deps, game } = setup(row({ state, firstPublishedAt: NOW }))

      await expect(
        updateGame(deps, { id: 'game-1', gameKey: 'Renamed' }),
      ).rejects.toEqual(code('GAME_ID_FIXED'))
      expect(game.update).not.toHaveBeenCalled()
    },
  )

  it('accepts the unchanged Game ID of a published game, and other edits', async () => {
    const { deps } = setup(row({ state: 'Published', firstPublishedAt: NOW }))
    const updated = await updateGame(deps, {
      id: 'game-1',
      gameKey: 'PlankObjectCatcher',
      title: 'Plank Catcher',
      needsRoomScan: false,
    })
    expect(updated).toMatchObject({
      title: 'Plank Catcher',
      needsRoomScan: false,
      gameIdFixed: true,
    })
  })

  it('refuses an unknown game', async () => {
    const { deps } = setup(null)
    await expect(updateGame(deps, { id: 'nope', title: 'x' })).rejects.toEqual(
      code('NOT_FOUND'),
    )
  })
})

describe('publishGame and unpublishGame', () => {
  it('publishes a draft and remembers when it was first published', async () => {
    const { deps } = setup()
    const published = await publishGame(deps, 'game-1', NOW)
    expect(published).toMatchObject({
      state: 'Published',
      publishedAt: NOW,
      firstPublishedAt: NOW,
      gameIdFixed: true,
    })
  })

  it('keeps the first publish time when an unpublished game is published again', async () => {
    const first = new Date('2026-11-01T00:00:00.000Z')
    const { deps } = setup(
      row({ state: 'Unpublished', firstPublishedAt: first }),
    )
    const published = await publishGame(deps, 'game-1', NOW)
    expect(published.firstPublishedAt).toEqual(first)
    expect(published.publishedAt).toEqual(NOW)
  })

  it('needs a thumbnail to publish', async () => {
    const { deps, game } = setup(row({ thumbnailKey: null }))
    await expect(publishGame(deps, 'game-1', NOW)).rejects.toEqual(
      code('PUBLISH_PRECONDITIONS'),
    )
    expect(game.update).not.toHaveBeenCalled()
  })

  it('refuses to publish a published game', async () => {
    const { deps } = setup(row({ state: 'Published' }))
    await expect(publishGame(deps, 'game-1', NOW)).rejects.toEqual(
      code('NOT_PUBLISHABLE'),
    )
  })

  it('unpublishes only a published game', async () => {
    const draft = setup()
    await expect(unpublishGame(draft.deps, 'game-1')).rejects.toEqual(
      code('NOT_PUBLISHED'),
    )
    const live = setup(row({ state: 'Published' }))
    expect((await unpublishGame(live.deps, 'game-1')).state).toBe('Unpublished')
  })
})

describe('listPublishedGames', () => {
  it('lists published games with their Game ID and thumbnail URL', async () => {
    const { deps } = setup(row({ state: 'Published' }))
    const games = await listPublishedGames(deps.prisma)
    expect(games).toEqual([
      {
        id: 'game-1',
        gameKey: 'PlankObjectCatcher',
        title: 'Plank Object Catcher',
        description: null,
        needsRoomScan: true,
        thumbnailUrl: expect.stringContaining('games/game-1/thumbnail-a.jpg'),
      },
    ])
  })

  it('leaves out drafts and unpublished games', async () => {
    const { deps, game } = setup(row({ state: 'Unpublished' }))
    expect(await listPublishedGames(deps.prisma)).toEqual([])
    expect(game.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { state: 'Published' } }),
    )
  })
})

describe('setGameThumbnail', () => {
  it('stores the image and removes the one it replaces', async () => {
    const { deps, s3, game } = setup()
    const file = new File(['img'], 'cover.png', { type: 'image/png' })

    const result = await setGameThumbnail(deps, { id: 'game-1', file })

    expect(s3.putObject).toHaveBeenCalledWith(
      expect.objectContaining({
        key: expect.stringMatching(/^games\/game-1\/thumbnail-.+\.png$/),
        contentType: 'image/png',
      }),
    )
    expect(game.update).toHaveBeenCalledWith({
      where: { id: 'game-1' },
      data: { thumbnailKey: result.thumbnailKey },
    })
    expect(s3.deleteObject).toHaveBeenCalledWith({
      key: 'games/game-1/thumbnail-a.jpg',
    })
  })

  it('refuses a file that is not an image', async () => {
    const { deps, s3 } = setup()
    const file = new File(['x'], 'notes.txt', { type: 'text/plain' })
    await expect(
      setGameThumbnail(deps, { id: 'game-1', file }),
    ).rejects.toEqual(code('INVALID_THUMBNAIL'))
    expect(s3.putObject).not.toHaveBeenCalled()
  })
})

describe('deleteGame', () => {
  it('removes the row and its thumbnail', async () => {
    const { deps, s3, rows } = setup()
    await deleteGame(deps, 'game-1')
    expect(rows.size).toBe(0)
    expect(s3.deleteObject).toHaveBeenCalledWith({
      key: 'games/game-1/thumbnail-a.jpg',
    })
  })

  it('refuses an unknown game', async () => {
    const { deps } = setup(null)
    await expect(deleteGame(deps, 'nope')).rejects.toBeInstanceOf(
      GameCatalogError,
    )
  })
})
