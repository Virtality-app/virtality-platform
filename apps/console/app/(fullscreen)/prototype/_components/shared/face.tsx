// PROTOTYPE: throwaway.

import PatientInitialsAvatar from '@/app/(app)/_components/patient-initials-avatar'
import type { Person } from './types'

const Face = ({
  person,
  className,
}: {
  person: Person
  className?: string
}) => (
  <PatientInitialsAvatar
    name={person.name}
    image={person.image}
    className={className}
  />
)

export default Face
