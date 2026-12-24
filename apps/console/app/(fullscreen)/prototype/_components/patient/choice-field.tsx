// PROTOTYPE: throwaway. A form field answered with one tap.
import { useWatch } from 'react-hook-form'
import Choices from '../shared/choices'
import type { Profile } from './use-row-edit'

const ChoiceField = ({
  form,
  name,
  label,
  options,
}: {
  form: Profile['form']
  name: 'sex' | 'language' | 'nprs'
  label: string
  options: { value: string; label: string }[]
}) => {
  // useWatch, not form.watch: the compiler would keep the first answer on show.
  const value = useWatch({ control: form.control, name })
  return (
    <Choices
      label={label}
      options={options}
      value={value ?? undefined}
      onPick={(next) =>
        form.setValue(name, next as never, { shouldDirty: true })
      }
    />
  )
}

export default ChoiceField
