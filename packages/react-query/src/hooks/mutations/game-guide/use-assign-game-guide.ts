import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useORPC } from '../../../orpc-context.js'

export function useAssignGameGuide() {
  const orpc = useORPC()
  const queryClient = useQueryClient()

  return useMutation(
    orpc.gameGuide.assign.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: orpc.gameGuide.key() })
      },
    }),
  )
}
