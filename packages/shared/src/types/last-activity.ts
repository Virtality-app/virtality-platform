/**
 * Last Activity: what a patient's last launch was, a program or a Game, and
 * which one. Like the Last Used Program and the last headset it is remembered
 * per browser in the console's local store (`patients` table), not in the
 * database. A TinyBase cell holds one primitive, so the store keeps the two
 * parts as `lastActivityKind` and `lastActivityId`.
 *
 * `id` is a Reusable Program id for PROGRAM, and a Game's catalog id
 * (`game.list` → `id`) for GAME.
 */
export const LAST_ACTIVITY_KIND = {
  Program: 'PROGRAM',
  Game: 'GAME',
} as const

export type LastActivityKind =
  (typeof LAST_ACTIVITY_KIND)[keyof typeof LAST_ACTIVITY_KIND]

export type LastActivity = { kind: LastActivityKind; id: string }

export type LastActivityCells = {
  lastActivityKind?: LastActivityKind
  lastActivityId?: string
}

export function toLastActivityCells(activity: LastActivity): {
  lastActivityKind: LastActivityKind
  lastActivityId: string
} {
  return { lastActivityKind: activity.kind, lastActivityId: activity.id }
}

/** Null when the cells are empty or hold something this build does not know. */
export function readLastActivity(
  cells: LastActivityCells,
): LastActivity | null {
  const { lastActivityKind: kind, lastActivityId: id } = cells
  if (!id) return null
  if (kind !== LAST_ACTIVITY_KIND.Program && kind !== LAST_ACTIVITY_KIND.Game) {
    return null
  }
  return { kind, id }
}
