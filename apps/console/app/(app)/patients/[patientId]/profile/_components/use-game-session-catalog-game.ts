'use client'

import { useGameList } from '@virtality/react-query'

/**
 * The published game behind a Game Session, if it is still published.
 * History keeps its own copy of the title, so this only adds the thumbnail
 * and tells the card whether to say "Not in catalog".
 */
export function useGameSessionCatalogGame(gameId: string | null) {
  const { data } = useGameList()
  const game = gameId
    ? data?.games.find((entry) => entry.id === gameId)
    : undefined
  return {
    thumbnailUrl: game?.thumbnailUrl ?? null,
    /** False only once the list has loaded without the game; never on an error. */
    inCatalog: Boolean(game) || !data,
  }
}
