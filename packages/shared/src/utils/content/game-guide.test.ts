import { describe, expect, it } from 'vitest'
import { bucketCdnUrl } from './bucket.ts'
import {
  changeGameGuideVideo,
  createGameGuide,
  getGameGuide,
  GameGuideError,
  listGameGuides,
  removeGameGuide,
  type GameGuideRecord,
  type GameGuideStore,
} from './game-guide.ts'

const created = new Date('2026-12-20T12:00:00.000Z')
const later = new Date('2026-12-21T12:00:00.000Z')

function createStore(initial: GameGuideRecord[] = []) {
  const records = [...initial]
  const store: GameGuideStore = {
    findAll: async () => records,
    find: async (guideKey) =>
      records.find((r) => r.guideKey === guideKey) ?? null,
    create: async (input) => {
      const record = { ...input, createdAt: created, updatedAt: created }
      records.push(record)
      return record
    },
    updateVideo: async (guideKey, objectKey) => {
      const record = records.find((r) => r.guideKey === guideKey)!
      Object.assign(record, { objectKey, updatedAt: later })
      return record
    },
    remove: async (guideKey) => {
      const index = records.findIndex((r) => r.guideKey === guideKey)
      if (index >= 0) records.splice(index, 1)
    },
  }
  return { store, records }
}

const roomScan: GameGuideRecord = {
  guideKey: 'roomScan',
  title: 'Room scan',
  objectKey: 'guides/room-scan.mp4',
  createdAt: created,
  updatedAt: created,
}

describe('game guides', () => {
  it('creates a guide with its CDN URL', async () => {
    const { store } = createStore()
    const guide = await createGameGuide(store, {
      guideKey: 'roomScan',
      title: 'Room scan',
      objectKey: ' guides/room-scan.mp4 ',
    })
    expect(guide).toEqual({
      ...roomScan,
      cdnUrl: bucketCdnUrl('guides/room-scan.mp4'),
    })
  })

  it('refuses a Guide ID that is taken', async () => {
    const { store } = createStore([roomScan])
    await expect(
      createGameGuide(store, {
        guideKey: 'roomScan',
        title: 'Another',
        objectKey: 'guides/other.mp4',
      }),
    ).rejects.toMatchObject({ code: 'GUIDE_ID_TAKEN' })
  })

  it('refuses a video that is not an MP4', async () => {
    const { store, records } = createStore()
    await expect(
      createGameGuide(store, {
        guideKey: 'roomScan',
        title: 'Room scan',
        objectKey: 'guides/room-scan.mov',
      }),
    ).rejects.toBeInstanceOf(GameGuideError)
    expect(records).toHaveLength(0)
  })

  it('lists guides by name', async () => {
    const { store } = createStore([
      roomScan,
      { ...roomScan, guideKey: 'headsetFit', title: 'Fitting the headset' },
    ])
    const guides = await listGameGuides(store)
    expect(guides.map((g) => g.title)).toEqual([
      'Fitting the headset',
      'Room scan',
    ])
  })

  it('gets a guide by Guide ID, or null when there is none', async () => {
    const { store } = createStore([roomScan])
    expect((await getGameGuide(store, 'roomScan'))?.title).toBe('Room scan')
    expect(await getGameGuide(store, 'headsetFit')).toBeNull()
  })

  it('changes a guide video, and refuses a guide that is gone', async () => {
    const { store } = createStore([roomScan])
    const guide = await changeGameGuideVideo(store, {
      guideKey: 'roomScan',
      objectKey: 'guides/room-scan-v2.mp4',
    })
    expect(guide.objectKey).toBe('guides/room-scan-v2.mp4')
    expect(guide.updatedAt).toEqual(later)
    await expect(
      changeGameGuideVideo(store, {
        guideKey: 'headsetFit',
        objectKey: 'guides/x.mp4',
      }),
    ).rejects.toMatchObject({ code: 'GUIDE_NOT_FOUND' })
  })

  it('removes a guide', async () => {
    const { store, records } = createStore([roomScan])
    await removeGameGuide(store, 'roomScan')
    expect(records).toHaveLength(0)
  })
})
