import { useMutation } from '@tanstack/react-query'
import { useORPC } from '../../../orpc-context.js'

export function useEndGameSession() {
  const orpc = useORPC()
  return useMutation(orpc.patientSession.endGame.mutationOptions())
}
