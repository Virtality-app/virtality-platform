import { useQuery } from '@tanstack/react-query'
import { useORPC } from '../../orpc-context.js'

interface UseExerciseProps {
  /** Adminboard only: the API ignores it for anyone who isn't an admin. */
  includeDisabled?: boolean
}

export function useExercise({ includeDisabled }: UseExerciseProps = {}) {
  const orpc = useORPC()
  return useQuery(
    orpc.exercise.list.queryOptions({
      input: { includeDisabled },
      staleTime: 'static',
    }),
  )
}
