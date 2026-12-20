import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useORPC } from '../../../orpc-context.js'

/** Points a Game Guide at another MP4. */
export function useChangeGameGuideVideo() {
  const orpc = useORPC()
  const queryClient = useQueryClient()

  return useMutation(
    orpc.gameGuide.changeVideo.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: orpc.gameGuide.key() })
      },
    }),
  )
}
