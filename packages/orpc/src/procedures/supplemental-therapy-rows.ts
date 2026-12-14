import type { PatientSessionForm } from '@virtality/shared/types'

export type SupplementalTherapyRelRow = {
  id: string
  patientSessionId: string
  supplementalTherapyId: string | null
  otherLabel: string | null
}

/**
 * One row per picked therapy, plus one for the free-text "Other" when it is
 * ticked and filled in.
 */
export function buildSupplementalTherapyRelRows(
  patientSessionId: string,
  therapies: PatientSessionForm,
  createId: () => string,
): SupplementalTherapyRelRow[] {
  const rows: SupplementalTherapyRelRow[] = therapies.methods.map(
    (supplementalTherapyId) => ({
      id: createId(),
      patientSessionId,
      supplementalTherapyId,
      otherLabel: null,
    }),
  )

  const otherLabel = therapies.otherText?.trim()
  if (therapies.otherEnabled && otherLabel) {
    rows.push({
      id: createId(),
      patientSessionId,
      supplementalTherapyId: null,
      otherLabel,
    })
  }

  return rows
}
