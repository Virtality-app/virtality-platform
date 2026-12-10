import { useQuery } from '@tanstack/react-query'
import type { PatientSessionKind, PatientSessionStatus } from '@virtality/db'
import { useORPC } from '../../../orpc-context.js'

export interface UsePatientSessionsInput {
  patientId: string
  statuses?: PatientSessionStatus[]
  kind?: PatientSessionKind
}

export function usePatientSessions({
  input,
}: {
  input: UsePatientSessionsInput
}) {
  const orpc = useORPC()
  return useQuery(orpc.patientSession.list.queryOptions({ input }))
}
