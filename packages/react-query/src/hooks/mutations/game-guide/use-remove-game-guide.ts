import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useORPC } from '../../../orpc-context.js'

/** Deletes a Game Guide. Its Bucket Object stays in storage. */
export function useRemoveGameGuide() {
  const orpc = useORPC()
  const queryClient = useQueryClient()

  return useMutation(
    orpc.gameGuide.remove.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: orpc.gameGuide.key() })
      },
    }),
  )
}
