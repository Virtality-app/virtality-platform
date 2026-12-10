import { useMutation } from '@tanstack/react-query'
import { useORPC } from '../../../orpc-context.js'

export function useStartGameSession() {
  const orpc = useORPC()
  return useMutation(orpc.patientSession.startGame.mutationOptions())
}
