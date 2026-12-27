type SelectedPatientsListProps = {
  patients: { id: string; name: string }[]
}

/** The names a bulk delete is about to remove, so a wrong tick gets noticed. */
const SelectedPatientsList = ({ patients }: SelectedPatientsListProps) => (
  <ul className='max-h-48 list-disc overflow-y-auto pl-5 text-sm font-medium'>
    {patients.map((patient) => (
      <li key={patient.id} className='ph-sensitive wrap-anywhere'>
        {patient.name}
      </li>
    ))}
  </ul>
)

export default SelectedPatientsList
