import { useZodForm } from '@/components/ui/use-zod-form'
import { exerciseThumbnailFormSchema } from '@/lib/exercise-thumbnail-form'
import {
  EXERCISE_THUMBNAIL_DEFAULT_FORM,
  captureExerciseThumbnail,
  formatExerciseThumbnailBytes,
  type ExerciseThumbnailCaptureInput,
  type ExerciseThumbnailVideoSource,
} from '@/lib/exercise-wizard-thumbnail'
import { getErrorMessage } from '@/lib/get-error-message'
import { useCallback, useEffect, useState } from 'react'
import { useWatch } from 'react-hook-form'

type GeneratedThumbnail = {
  blob: Blob
  previewUrl: string
}

/**
 * Capture settings (a react-hook-form form, errors under each field) and
 * the frame grabbed from the video with them. The settings render inside
 * other forms, so they have no `<form>` of their own: `generate` validates
 * and captures.
 */
export function useExerciseThumbnailGenerator(
  source: ExerciseThumbnailVideoSource | null,
) {
  const form = useZodForm(exerciseThumbnailFormSchema, {
    defaultValues: EXERCISE_THUMBNAIL_DEFAULT_FORM,
  })
  const format = useWatch({ control: form.control, name: 'format' })
  const [generated, setGenerated] = useState<GeneratedThumbnail | null>(null)
  const [status, setStatus] = useState('Ready')
  const [error, setError] = useState<string | null>(null)
  const [isBusy, setIsBusy] = useState(false)

  const sourceKey = source
    ? source.kind === 'cdn'
      ? source.url
      : source.file
    : null

  // Discard the preview whenever the video source changes.
  useEffect(() => {
    setGenerated(null)
    setError(null)
    setStatus('Ready')
  }, [sourceKey])

  // Revoke the object URL when the preview is replaced or unmounted.
  useEffect(() => {
    if (!generated) return
    return () => URL.revokeObjectURL(generated.previewUrl)
  }, [generated])

  const capture = async (input: ExerciseThumbnailCaptureInput) => {
    if (!source) {
      setError('Pick or select a video first.')
      return
    }

    setError(null)
    setStatus('Generating thumbnail...')
    setIsBusy(true)

    try {
      const blob = await captureExerciseThumbnail(source, input)
      setGenerated({ blob, previewUrl: URL.createObjectURL(blob) })
      setStatus(`Thumbnail ready (${formatExerciseThumbnailBytes(blob.size)}).`)
    } catch (generationError) {
      setError(
        getErrorMessage(
          generationError,
          'Unexpected error during thumbnail generation.',
        ),
      )
      setGenerated(null)
      setStatus('Generation failed')
    } finally {
      setIsBusy(false)
    }
  }

  const generate = () => form.handleSubmit(capture)()

  const clear = useCallback(() => {
    setGenerated(null)
    setStatus('Ready')
  }, [])

  return {
    form,
    format,
    generated,
    status,
    error,
    isBusy,
    generate,
    clear,
  }
}
