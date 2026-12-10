import { useMutation } from '@tanstack/react-query'
import { useORPC } from '../../../orpc-context.js'

export function useRecordGameRun() {
  const orpc = useORPC()
  return useMutation(orpc.patientSession.recordGameRun.mutationOptions())
}
