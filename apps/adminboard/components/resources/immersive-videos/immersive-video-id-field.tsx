'use client'

import { FormInput } from '@/components/ui/form'
import { IMMERSIVE_VIDEO_ID_HINT } from '@/lib/immersive-video-file-kind'
import type { ImmersiveVideoFileFormValues } from '@/lib/immersive-video-forms'
import { Input } from '@virtality/ui/components/input'
import { Label } from '@virtality/ui/components/label'
import { useFormContext } from 'react-hook-form'

/** Admin-chosen Video ID, editable only until the first upload verifies. */
export function ImmersiveVideoIdField({
  currentId,
  editable,
}: {
  currentId: string
  editable: boolean
}) {
  const { control } = useFormContext<ImmersiveVideoFileFormValues>()

  if (!editable) {
    return (
      <div className='space-y-2'>
        <Label htmlFor='immersive-video-id'>Video ID</Label>
        <Input
          id='immersive-video-id'
          value={currentId}
          readOnly
          className='text-muted-foreground font-mono'
        />
        <p className='text-muted-foreground text-sm'>
          Fixed: headsets may already hold this video under it.
        </p>
      </div>
    )
  }

  return (
    <FormInput
      control={control}
      name='videoId'
      label='Video ID'
      description={IMMERSIVE_VIDEO_ID_HINT}
      placeholder={currentId}
      inputClassName='font-mono'
      autoComplete='off'
    />
  )
}
