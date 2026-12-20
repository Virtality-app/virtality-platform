import { useQuery } from '@tanstack/react-query'
import { useORPC } from '../../../orpc-context.js'

/** One Game Guide by its Guide ID, for the console. Null when there is none. */
export function useGameGuide(
  guideKey: string,
  options: { enabled?: boolean } = {},
) {
  const orpc = useORPC()
  return useQuery({
    ...orpc.gameGuide.get.queryOptions({ input: { guideKey } }),
    enabled: options.enabled ?? true,
  })
}
