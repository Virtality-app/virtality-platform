// PROTOTYPE: throwaway. The patient's page. Edits are real, sessions are not.
import PatientPage from '../../_components/patient/patient-page'

export default async function Page({
  params,
}: {
  params: Promise<{ patientId: string }>
}) {
  return <PatientPage patientId={(await params).patientId} />
}
