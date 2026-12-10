import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useORPC } from '../../../orpc-context.js'

/**
 * Refreshes both lists: the Adminboard catalog and the published Games the
 * console reads, since publishing or deleting changes what physios see.
 */
function useInvalidateGameCatalog() {
  const orpc = useORPC()
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: orpc.game.listCatalog.key() }),
      queryClient.invalidateQueries({ queryKey: orpc.game.list.key() }),
    ])
}

export function useCreateGame() {
  const orpc = useORPC()
  const invalidate = useInvalidateGameCatalog()
  return useMutation(
    orpc.game.create.mutationOptions({ onSuccess: () => invalidate() }),
  )
}

export function useUpdateGame() {
  const orpc = useORPC()
  const invalidate = useInvalidateGameCatalog()
  return useMutation(
    orpc.game.update.mutationOptions({ onSuccess: () => invalidate() }),
  )
}

export function useSetGameThumbnail() {
  const orpc = useORPC()
  const invalidate = useInvalidateGameCatalog()
  return useMutation(
    orpc.game.setThumbnail.mutationOptions({ onSuccess: () => invalidate() }),
  )
}

export function usePublishGame() {
  const orpc = useORPC()
  const invalidate = useInvalidateGameCatalog()
  return useMutation(
    orpc.game.publish.mutationOptions({ onSuccess: () => invalidate() }),
  )
}

export function useUnpublishGame() {
  const orpc = useORPC()
  const invalidate = useInvalidateGameCatalog()
  return useMutation(
    orpc.game.unpublish.mutationOptions({ onSuccess: () => invalidate() }),
  )
}

export function useDeleteGame() {
  const orpc = useORPC()
  const invalidate = useInvalidateGameCatalog()
  return useMutation(
    orpc.game.delete.mutationOptions({ onSuccess: () => invalidate() }),
  )
}
