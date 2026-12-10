import { useQuery, type UseQueryResult } from '@tanstack/react-query'
import type { GameAdminRow } from '@virtality/orpc/client'
import { useORPC } from '../../../orpc-context.js'

/** Every Game in the Adminboard catalog, whatever its Game State. */
export function useGameCatalog(): UseQueryResult<GameAdminRow[]> {
  const orpc = useORPC()
  return useQuery(orpc.game.listCatalog.queryOptions())
}
