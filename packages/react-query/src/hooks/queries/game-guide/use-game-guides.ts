import { useQuery } from '@tanstack/react-query'
import { useORPC } from '../../../orpc-context.js'

/** Every Game Guide slot and its video, for Adminboard. */
export function useGameGuides() {
  const orpc = useORPC()
  return useQuery(orpc.gameGuide.list.queryOptions())
}
