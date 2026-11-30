'use client'

import type { Exercise } from '@virtality/db'
import { useUpdateExerciseFamilyMedia } from '@virtality/react-query'
import { useState } from 'react'
import { notify } from '@/lib/notify'

type ExerciseMedia = { image: string | null; video: string | null }

/** Unsaved image and video for one Exercise family, saved to every row of it. */
export function useExerciseMediaEditor(
  exercise: Exercise,
  onSaved: () => void,
) {
  const [media, setMedia] = useState<ExerciseMedia>({
    image: exercise.image,
    video: exercise.video,
  })
  const mutation = useUpdateExerciseFamilyMedia()

  const isDirty =
    media.image !== exercise.image || media.video !== exercise.video

  const change = (patch: Partial<ExerciseMedia>) =>
    setMedia((current) => ({ ...current, ...patch }))

  const save = async () => {
    try {
      const { updated } = await mutation.mutateAsync({
        displayName: exercise.displayName,
        image: media.image,
        video: media.video,
      })
      notify.success(
        updated === 1 ? 'Media saved.' : `Media saved to ${updated} exercises.`,
      )
      onSaved()
    } catch (error) {
      notify.error('Saving media failed.', error)
    }
  }

  return { media, change, save, isDirty, isSaving: mutation.isPending }
}
