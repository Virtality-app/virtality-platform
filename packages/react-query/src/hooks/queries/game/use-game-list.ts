import { useQuery, type UseQueryResult } from '@tanstack/react-query'
import type { GameConsoleListItem } from '@virtality/orpc/client'
import { useORPC } from '../../../orpc-context.js'

/** The published Games a physio can load, sorted by title. */
export function useGameList(): UseQueryResult<{
  games: GameConsoleListItem[]
}> {
  const orpc = useORPC()
  return useQuery({
    ...orpc.game.list.queryOptions(),
    refetchOnWindowFocus: true,
  })
}
