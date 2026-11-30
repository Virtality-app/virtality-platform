'use client'

import type { Exercise } from '@virtality/db'
import { useUpdateExerciseFamilyMedia } from '@virtality/react-query'
import { useForm, useWatch } from 'react-hook-form'
import { notify } from '@/lib/notify'

type ExerciseMedia = { image: string | null; video: string | null }

/** Unsaved image and video for one Exercise family, saved to every row of it. */
export function useExerciseMediaEditor(
  exercise: Exercise,
  onSaved: () => void,
) {
  const form = useForm<ExerciseMedia>({
    defaultValues: { image: exercise.image, video: exercise.video },
  })
  // Both fields have defaults, so the watched values are complete.
  const media = useWatch({ control: form.control }) as ExerciseMedia
  const mutation = useUpdateExerciseFamilyMedia()

  const isDirty =
    media.image !== exercise.image || media.video !== exercise.video

  const change = (patch: Partial<ExerciseMedia>) => {
    for (const [name, value] of Object.entries(patch)) {
      form.setValue(name as keyof ExerciseMedia, value, { shouldDirty: true })
    }
  }

  const save = async () => {
    try {
      const { updated } = await mutation.mutateAsync({
        displayName: exercise.displayName,
        image: media.image,
        video: media.video,
      })
      notify.success(
        updated === 1 ? 'Media saved' : `Media saved to ${updated} exercises`,
      )
      onSaved()
    } catch (error) {
      notify.error('Failed to save media', error)
    }
  }

  return { media, change, save, isDirty, isSaving: mutation.isPending }
}
