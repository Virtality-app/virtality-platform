// PROTOTYPE: throwaway.
/* eslint-disable i18next/no-literal-string */
import { Button } from '@virtality/ui/components/button'

const SaveCancel = ({
  onSave,
  onCancel,
  saving,
  disabled,
  label = 'Save',
}: {
  onSave: () => void
  onCancel: () => void
  saving?: boolean
  disabled?: boolean
  label?: string
}) => (
  <div className='mt-4 flex gap-2'>
    <Button
      type='button'
      variant='primary'
      className='h-11 px-6 text-base'
      disabled={saving || disabled}
      onClick={onSave}
    >
      {saving ? 'Saving' : label}
    </Button>
    <Button
      type='button'
      variant='outline'
      className='h-11 text-base'
      onClick={onCancel}
    >
      Cancel
    </Button>
  </div>
)

export default SaveCancel
