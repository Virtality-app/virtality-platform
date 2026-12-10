'use client'

import { useGameList } from '@virtality/react-query'

/**
 * The published game behind a Game Session, if it is still published.
 * History keeps its own copy of the title, so this only adds the thumbnail
 * and tells the card whether to say "Not in catalog".
 */
export function useGameSessionCatalogGame(gameId: string | null) {
  const { data, isPending } = useGameList()
  const game = gameId
    ? data?.games.find((entry) => entry.id === gameId)
    : undefined
  return {
    thumbnailUrl: game?.thumbnailUrl ?? null,
    /** False only once the list loaded without the game. */
    inCatalog: Boolean(game) || (gameId != null && isPending),
  }
}
