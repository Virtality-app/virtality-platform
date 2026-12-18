import { describe, expect, it } from 'vitest'
import { pickHomeItems } from './home'

type Item = { slug: string; showOnHome?: boolean }

/** Newest first, as the API returns them. */
const items: Item[] = [
  { slug: 'newest' },
  { slug: 'second' },
  { slug: 'third' },
  { slug: 'fourth' },
  { slug: 'oldest' },
]

const slugs = (list: Item[]) => list.map((item) => item.slug)

describe('pickHomeItems', () => {
  it('shows the three newest when nothing is picked', () => {
    expect(slugs(pickHomeItems(items))).toEqual(['newest', 'second', 'third'])
  })

  it('puts picked items first and fills the rest with the newest', () => {
    const list = items.map((item) => ({
      ...item,
      showOnHome: item.slug === 'oldest',
    }))
    expect(slugs(pickHomeItems(list))).toEqual(['oldest', 'newest', 'second'])
  })

  it('shows only picked items when three are picked, newest first', () => {
    const list = items.map((item) => ({
      ...item,
      showOnHome: ['second', 'fourth', 'oldest'].includes(item.slug),
    }))
    expect(slugs(pickHomeItems(list))).toEqual(['second', 'fourth', 'oldest'])
  })

  it('shows what there is when there are fewer items than slots', () => {
    expect(slugs(pickHomeItems(items.slice(0, 2)))).toEqual([
      'newest',
      'second',
    ])
  })
})
