import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useORPC } from '../../../orpc-context.js'

/** Creates a Game Guide. */
export function useCreateGameGuide() {
  const orpc = useORPC()
  const queryClient = useQueryClient()

  return useMutation(
    orpc.gameGuide.create.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: orpc.gameGuide.key() })
      },
    }),
  )
}
