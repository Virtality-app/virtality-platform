// PROTOTYPE: throwaway. What to know before treating them.
/* eslint-disable i18next/no-literal-string */
import { useMedicalHistory } from '@virtality/react-query'
import { Textarea } from '@virtality/ui/components/textarea'
import { useClientT } from '@/i18n/use-client-t'
import { markedBodyAreas } from '@/lib/body-areas'
import BodyEditor from './body-editor'
import Facts from './facts'
import PainEditor from './pain-editor'
import type { Profile, RowEdit } from './use-row-edit'

const TEXT = [
  { name: 'complaints', label: 'Complaint' },
  { name: 'diagnosis', label: 'Diagnosis' },
  { name: 'anamneses', label: 'History' },
  { name: 'expectations', label: 'Hopes for' },
] as const

const PatientNotes = ({
  patientId,
  profile,
  edit,
}: {
  patientId: string
  profile: Profile
  edit: RowEdit
}) => {
  const { t } = useClientT('patients')
  const { data: saved } = useMedicalHistory({ patientId })
  const { form, bodyAreas, setBodyAreas } = profile
  const areas = markedBodyAreas(bodyAreas).map(({ view, part }) => {
    const name = t(`bodyParts.${part}`)
    return view === 'back' ? t('profile.backPart', { part: name }) : name
  })

  return (
    <Facts
      title='Good to know'
      edit={edit}
      saving={profile.isSaving}
      facts={[
        {
          name: 'pain',
          label: 'Pain',
          value: saved?.nprs ? `${saved.nprs} out of 10` : null,
          editor: <PainEditor form={form} />,
        },
        {
          name: 'areas',
          label: 'Hurts at',
          value: areas.join(', '),
          editor: <BodyEditor value={bodyAreas} onChange={setBodyAreas} />,
        },
        ...TEXT.map(({ name, label }) => ({
          name,
          label,
          value: saved?.[name],
          editor: (
            <Textarea
              {...form.register(name)}
              aria-label={label}
              className='min-h-32 text-base md:text-base'
            />
          ),
        })),
      ]}
    />
  )
}

export default PatientNotes
