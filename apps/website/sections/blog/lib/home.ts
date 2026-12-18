import { BLOG_HOME_SLOTS } from '@virtality/shared/types'

/**
 * The items a home page strip shows: those picked in Adminboard first, then
 * the newest unpicked ones until the strip is full. Keeps the input's
 * newest-first order within each group.
 */
export function pickHomeItems<T extends { showOnHome?: boolean }>(
  items: readonly T[],
  slots: number = BLOG_HOME_SLOTS,
): T[] {
  const picked = items.filter((item) => item.showOnHome)
  const rest = items.filter((item) => !item.showOnHome)
  return [...picked, ...rest].slice(0, slots)
}
