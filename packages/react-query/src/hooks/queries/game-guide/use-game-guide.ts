import { useQuery } from '@tanstack/react-query'
import type { GameGuideSlot } from '@virtality/shared/types'
import { useORPC } from '../../../orpc-context.js'

/** One Game Guide slot's video, for the console. */
export function useGameGuide(slot: GameGuideSlot) {
  const orpc = useORPC()
  return useQuery(orpc.gameGuide.get.queryOptions({ input: { slot } }))
}
