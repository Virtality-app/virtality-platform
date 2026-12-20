import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useORPC } from '../../../orpc-context.js'

export function useClearGameGuide() {
  const orpc = useORPC()
  const queryClient = useQueryClient()

  return useMutation(
    orpc.gameGuide.clear.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: orpc.gameGuide.key() })
      },
    }),
  )
}
