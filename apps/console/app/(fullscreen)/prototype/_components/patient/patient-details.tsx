// PROTOTYPE: throwaway.
/* eslint-disable i18next/no-literal-string */
import { format } from 'date-fns'
import { FormField, FormInput } from '@/components/ui/form'
import PhoneInput from '@/components/ui/phone-input'
import PatientDobField from '@/app/(app)/patients/_components/patient-dob-field'
import ChoiceField from './choice-field'
import Facts from './facts'
import type { Profile, RowEdit } from './use-row-edit'

const CHOICES = [
  {
    name: 'sex',
    label: 'Sex',
    options: [
      { value: 'female', label: 'Female' },
      { value: 'male', label: 'Male' },
    ],
  },
  {
    name: 'language',
    label: 'Speaks',
    options: [
      { value: 'Greek', label: 'Greek' },
      { value: 'English', label: 'English' },
    ],
  },
] as const
const TEXT = [
  { name: 'email', label: 'Email', unit: '' },
  { name: 'occupation', label: 'Work', unit: '' },
  { name: 'height', label: 'Height', unit: ' cm' },
  { name: 'weight', label: 'Weight', unit: ' kg' },
] as const

const PatientDetails = ({
  profile,
  edit,
}: {
  profile: Profile
  edit: RowEdit
}) => {
  const { form, patient } = profile
  if (!patient) return null

  return (
    <Facts
      title='Details'
      edit={edit}
      saving={profile.isSaving}
      facts={[
        {
          name: 'name',
          label: 'Name',
          value: patient.name,
          editor: (
            <FormInput control={form.control} name='name' label='Full name' />
          ),
        },
        {
          name: 'dob',
          label: 'Born',
          value: patient.dob
            ? format(new Date(patient.dob), 'd MMMM yyyy')
            : null,
          editor: <PatientDobField form={form} />,
        },
        ...CHOICES.map(({ name, label, options }) => ({
          name,
          label,
          value: options.find((o) => o.value === patient[name])?.label,
          editor: (
            <ChoiceField
              form={form}
              name={name}
              label={label}
              options={[...options]}
            />
          ),
        })),
        {
          name: 'phone',
          label: 'Phone',
          value: patient.phone,
          editor: (
            <FormField control={form.control} name='phone' label='Phone number'>
              {(field) => (
                <PhoneInput
                  id={field.id}
                  value={field.value ?? undefined}
                  onChange={field.onChange}
                  disabled={field.disabled}
                />
              )}
            </FormField>
          ),
        },
        ...TEXT.map(({ name, label, unit }) => ({
          name,
          label,
          value: patient[name] ? `${patient[name]}${unit}` : null,
          editor: (
            <FormInput
              control={form.control}
              name={name}
              label={unit ? `${label} in${unit}` : label}
            />
          ),
        })),
      ]}
    />
  )
}

export default PatientDetails
