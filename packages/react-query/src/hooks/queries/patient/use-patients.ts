import { useQuery } from '@tanstack/react-query'
import { useORPC } from '../../../orpc-context.js'

export interface UsePatientsInput {
  orderBy?: { updatedAt: 'asc' | 'desc' }
}

export function usePatients(input?: UsePatientsInput) {
  const orpc = useORPC()
  return useQuery(orpc.patient.list.queryOptions({ input: { ...input } }))
}
