// PROTOTYPE: throwaway. One row is open at a time on the whole page. Moving on
// saves it. Only Cancel throws something away.
import { useState } from 'react'
import type { usePatientProfileForm } from '@/app/(app)/patients/[patientId]/profile/_components/use-patient-profile-form'

export type Profile = ReturnType<typeof usePatientProfileForm>
export type RowEdit = ReturnType<typeof useRowEdit>

export function useRowEdit(profile: Profile) {
  const { form, isDirty, isSaving, bodyAreas, setBodyAreas, onSubmit } = profile
  const [row, setRow] = useState<string | null>(null)
  const [areasBefore, setAreasBefore] = useState(bodyAreas)
  const [leaving, setLeaving] = useState<{
    to: string | null
    sent: boolean
  } | null>(null)

  // A finished save resets the form, so the next row opens only after that.
  // Opened sooner, it would lose what was typed. A failed save stays open.
  if (leaving && isSaving && !leaving.sent) {
    setLeaving({ ...leaving, sent: true })
  }
  if (leaving?.sent && !isSaving && !isDirty) {
    setLeaving(null)
    setRow(leaving.to)
    setAreasBefore(bodyAreas)
  }

  const go = async (to: string | null) => {
    if (isSaving) return
    if (!isDirty) {
      setAreasBefore(bodyAreas)
      setRow(to)
      return
    }
    // Shows the error on the field, or in a toast when it is another field's.
    const valid = await form.trigger()
    setLeaving(valid ? { to, sent: false } : null)
    await onSubmit()
  }
  const cancel = () => {
    if (isSaving) return
    form.reset()
    if (row === 'areas') setBodyAreas(areasBefore)
    setLeaving(null)
    setRow(null)
  }

  return {
    row,
    save: () => void go(null),
    cancel,
    toggle: (name: string) => void go(row === name ? null : name),
  }
}
