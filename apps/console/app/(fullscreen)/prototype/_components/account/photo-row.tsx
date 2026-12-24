// PROTOTYPE: throwaway.
/* eslint-disable i18next/no-literal-string */
import { useEffect, useMemo } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import { Button } from '@virtality/ui/components/button'
import PatientInitialsAvatar from '@/app/(app)/_components/patient-initials-avatar'
import type {
  SessionUser,
  UserForm,
} from '@/app/(app)/user/[id]/profile/_components/profile-info-form'
import OpenRow from '../shared/open-row'
import SaveCancel from '../shared/save-cancel'

const PhotoRow = ({
  user,
  form,
  saving,
  onSave,
  onCancel,
  open,
  onToggle,
}: {
  user: SessionUser
  form: UseFormReturn<UserForm>
  saving: boolean
  onSave: () => void
  onCancel: () => void
  open: boolean
  onToggle: () => void
}) => {
  const picked = form.watch('image')
  const preview = useMemo(
    () => (picked instanceof File ? URL.createObjectURL(picked) : picked),
    [picked],
  )
  useEffect(
    () => () => {
      if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview)
    },
    [preview],
  )

  return (
    <OpenRow
      label='Photo'
      value={<PatientInitialsAvatar name={user.name} image={user.image} />}
      open={open}
      onToggle={onToggle}
    >
      <div className='flex flex-wrap items-center gap-4'>
        <PatientInitialsAvatar
          name={user.name}
          image={preview}
          className='size-24 text-2xl'
        />
        <Button asChild variant='outline' className='h-11 text-base'>
          <label className='focus-within:ring-ring/50 cursor-pointer focus-within:ring-[3px]'>
            Choose a photo
            <input
              type='file'
              accept='image/*'
              className='sr-only'
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) form.setValue('image', file, { shouldDirty: true })
              }}
            />
          </label>
        </Button>
        {picked ? (
          <Button
            type='button'
            variant='ghost'
            className='h-11 text-base'
            onClick={() => form.setValue('image', null, { shouldDirty: true })}
          >
            Use initials instead
          </Button>
        ) : null}
      </div>
      <SaveCancel onSave={onSave} onCancel={onCancel} saving={saving} />
    </OpenRow>
  )
}

export default PhotoRow
