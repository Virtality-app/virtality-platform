import { describe, expect, it } from 'vitest'
import type { GameGuideSlot } from '../../types/game-guide.ts'
import { bucketCdnUrl } from './bucket.ts'
import {
  assignGameGuide,
  clearGameGuide,
  getGameGuide,
  GameGuideValidationError,
  listGameGuides,
  type GameGuideRecord,
  type GameGuideStore,
} from './game-guide.ts'

const now = new Date('2026-12-20T12:00:00.000Z')

function createStore(initial: GameGuideRecord[] = []) {
  const records = [...initial]
  const store: GameGuideStore = {
    findAll: async () => records,
    find: async (slot) => records.find((r) => r.slot === slot) ?? null,
    upsert: async (slot: GameGuideSlot, objectKey: string) => {
      const existing = records.find((r) => r.slot === slot)
      if (existing) {
        Object.assign(existing, { objectKey, updatedAt: now })
        return existing
      }
      const record = { slot, objectKey, createdAt: now, updatedAt: now }
      records.push(record)
      return record
    },
    remove: async (slot) => {
      const index = records.findIndex((r) => r.slot === slot)
      if (index >= 0) records.splice(index, 1)
    },
  }
  return { store, records }
}

describe('game guides', () => {
  it('lists every slot, with no video until one is chosen', async () => {
    const { store } = createStore()
    expect(await listGameGuides(store)).toEqual([
      { slot: 'roomScan', objectKey: null, cdnUrl: null, updatedAt: null },
    ])
  })

  it('assigns an MP4 to a slot and serves its CDN URL', async () => {
    const { store } = createStore()
    const item = await assignGameGuide(store, {
      slot: 'roomScan',
      objectKey: ' guides/room-scan.mp4 ',
    })
    expect(item).toEqual({
      slot: 'roomScan',
      objectKey: 'guides/room-scan.mp4',
      cdnUrl: bucketCdnUrl('guides/room-scan.mp4'),
      updatedAt: now,
    })
    expect(await getGameGuide(store, 'roomScan')).toEqual(item)
  })

  it('replaces the video of a slot that has one', async () => {
    const { store, records } = createStore()
    await assignGameGuide(store, { slot: 'roomScan', objectKey: 'a.mp4' })
    await assignGameGuide(store, { slot: 'roomScan', objectKey: 'b.mp4' })
    expect(records).toHaveLength(1)
    expect(records[0]?.objectKey).toBe('b.mp4')
  })

  it('refuses a file that is not an MP4', async () => {
    const { store } = createStore()
    await expect(
      assignGameGuide(store, { slot: 'roomScan', objectKey: 'a.mov' }),
    ).rejects.toBeInstanceOf(GameGuideValidationError)
  })

  it('clears a slot without a video to clear', async () => {
    const { store } = createStore()
    expect(await clearGameGuide(store, 'roomScan')).toEqual({
      slot: 'roomScan',
      objectKey: null,
      cdnUrl: null,
      updatedAt: null,
    })
  })

  it('ignores rows for slots the code no longer has', async () => {
    const { store } = createStore([
      { slot: 'gone', objectKey: 'x.mp4', createdAt: now, updatedAt: now },
    ])
    expect((await listGameGuides(store)).map((item) => item.slot)).toEqual([
      'roomScan',
    ])
  })
})
