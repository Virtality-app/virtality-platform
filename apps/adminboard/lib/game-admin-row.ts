export type GameCatalogState = 'Draft' | 'Published' | 'Unpublished'

export const GAME_CATALOG_STATES: GameCatalogState[] = [
  'Draft',
  'Published',
  'Unpublished',
]

export type GameAdminRow = {
  id: string
  /** The Game ID. */
  gameKey: string
  title: string
  description: string | null
  thumbnailUrl: string | null
  needsRoomScan: boolean
  state: GameCatalogState
  /** True once first published: the Game ID can no longer change. */
  gameIdFixed: boolean
  firstPublishedAt: Date | string | null
  publishedAt: Date | string | null
  createdAt: Date | string
  updatedAt: Date | string
}

export type GameRowAction = 'Edit' | 'Publish' | 'Unpublish' | 'Delete'

export function gameRowActions(
  row: Pick<GameAdminRow, 'state'>,
): GameRowAction[] {
  if (row.state === 'Published') return ['Edit', 'Unpublish', 'Delete']
  return ['Edit', 'Publish', 'Delete']
}

/** Why a Game cannot be published yet, or null when it can. */
export function gamePublishPreconditionLabel(
  row: Pick<GameAdminRow, 'title' | 'thumbnailUrl'>,
): string | null {
  const missing: string[] = []
  if (!row.title.trim()) missing.push('a title')
  if (!row.thumbnailUrl) missing.push('a thumbnail')
  if (missing.length === 0) return null
  return `Add ${missing.join(' and ')} to publish`
}

export function gameDisplayTitle(row: Pick<GameAdminRow, 'title'>): string {
  return row.title.trim() || 'Untitled'
}
