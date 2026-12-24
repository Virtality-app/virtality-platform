// PROTOTYPE: throwaway.
/* eslint-disable i18next/no-literal-string */
import ChoiceField from './choice-field'
import type { Profile } from './use-row-edit'

const PAIN = Array.from({ length: 11 }, (_, n) => ({
  value: String(n),
  label: String(n),
}))

const PainEditor = ({ form }: { form: Profile['form'] }) => (
  <>
    <p className='text-muted-foreground mb-3'>
      0 is no pain, 10 is the worst they can imagine.
    </p>
    <ChoiceField form={form} name='nprs' label='Pain' options={PAIN} />
  </>
)

export default PainEditor
