// PROTOTYPE: throwaway. Today's patient profile, without the sidebar. It is the
// real one: Save and Delete change the database.
import PatientFormEdit from '@/app/(app)/patients/[patientId]/profile/_components/patient-form-edit'
import BackBar from '../../_components/shared/back-bar'

export default async function PrototypePatientPage({
  params,
}: {
  params: Promise<{ patientId: string }>
}) {
  const { patientId } = await params
  return (
    // Hides the profile's own link back to the patients list.
    <main className='[&_nav:has(a[href="/patients"])]:hidden'>
      <BackBar href={`/prototype?patient=${patientId}`} />
      <PatientFormEdit patientId={patientId} />
    </main>
  )
}
