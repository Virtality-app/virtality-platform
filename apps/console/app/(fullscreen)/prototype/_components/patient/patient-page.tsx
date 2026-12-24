// PROTOTYPE: throwaway. One page, no tabs: what happened, what to know, who
// they are. Every fact is changed where it is shown.
/* eslint-disable i18next/no-literal-string */
'use client'

import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { Play } from 'lucide-react'
import { Button } from '@virtality/ui/components/button'
import { Skeleton } from '@virtality/ui/components/skeleton'
import { NavigationGuardDialog } from '@/components/dialogs/navigation-guard-dialog'
import useNavigationGuard from '@/hooks/use-navigation-guard'
import { ageFromDob } from '@/lib/patient-profile-summary'
import { usePatientProfileForm } from '@/app/(app)/patients/[patientId]/profile/_components/use-patient-profile-form'
import { usePatientSessionSummary } from '@/app/(app)/patients/[patientId]/profile/_components/use-patient-session-summary'
import { useClinicContext } from '../shared/clinic-context'
import PageFrame from '../shared/page-frame'
import DeletePatient from './delete-patient'
import PatientDetails from './patient-details'
import PatientNotes from './patient-notes'
import PatientSessions from './patient-sessions'
import { useRowEdit } from './use-row-edit'

const PatientPage = ({ patientId }: { patientId: string }) => {
  const profile = usePatientProfileForm(patientId)
  const edit = useRowEdit(profile)
  const { lastVisitAt } = usePatientSessionSummary(patientId)
  const clinic = useClinicContext()
  const { guard } = useNavigationGuard(profile.isDirty)
  const { patient } = profile
  const busy = clinic.sessions.some((s) => s.patient.id === patientId)

  if (!patient) {
    return (
      <PageFrame title={<Skeleton className='h-12 w-80' />}>
        <Skeleton className='h-96 w-full' />
      </PageFrame>
    )
  }
  const age = ageFromDob(patient.dob)

  return (
    <PageFrame
      title={<span className='ph-sensitive'>{patient.name}</span>}
      lead={[
        age === null ? null : `${age} years old`,
        lastVisitAt
          ? `${age === null ? 'Last' : 'last'} session ${formatDistanceToNow(lastVisitAt, { addSuffix: true })}`
          : `${age === null ? 'No' : 'no'} sessions yet`,
      ]
        .filter(Boolean)
        .join(', ')}
      action={
        busy ? null : (
          <Button asChild variant='primary' className='h-11 px-6 text-base'>
            <Link href={`/prototype?patient=${patientId}`}>
              <Play className='fill-current' /> Start a session
            </Link>
          </Button>
        )
      }
      backLabel='Back'
      wide
    >
      <div className='grid gap-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:grid-rows-[auto_1fr]'>
        {/* First on a tablet, beside the sessions on a laptop. */}
        <div className='min-w-0 lg:col-start-2'>
          <PatientNotes patientId={patientId} profile={profile} edit={edit} />
        </div>
        <div className='min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1'>
          <PatientSessions patientId={patientId} />
        </div>
        <div className='min-w-0 lg:col-start-2'>
          <PatientDetails profile={profile} edit={edit} />
        </div>
      </div>
      <DeletePatient patient={patient} />
      <NavigationGuardDialog
        {...guard}
        title='Leave without saving?'
        description='What you just changed will be lost.'
      />
    </PageFrame>
  )
}

export default PatientPage
