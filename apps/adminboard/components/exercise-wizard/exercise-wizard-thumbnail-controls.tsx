'use client'

import { ExerciseWizardThumbnailOrientation } from '@/components/exercise-wizard/exercise-wizard-thumbnail-orientation'
import { FormInput, FormSelect } from '@/components/ui/form'
import { SelectItem } from '@/components/ui/select'
import {
  EXERCISE_THUMBNAIL_FORMATS,
  EXERCISE_THUMBNAIL_MAX_DIMENSION,
  EXERCISE_THUMBNAIL_ORIENTATION_PRESETS,
  exerciseThumbnailOrientationFor,
  type ExerciseThumbnailFormState,
} from '@/lib/exercise-wizard-thumbnail'
import { useWatch, type UseFormReturn, type FieldValues } from 'react-hook-form'

type ExerciseWizardThumbnailControlsProps = {
  form: UseFormReturn<ExerciseThumbnailFormState, unknown, FieldValues>
  disabled: boolean
}

/** Timestamp, size, format and quality for a thumbnail grabbed from video. */
export function ExerciseWizardThumbnailControls({
  form,
  disabled,
}: ExerciseWizardThumbnailControlsProps) {
  const { control } = form
  const [width, height, format] = useWatch({
    control,
    name: ['width', 'height', 'format'],
  })

  return (
    <div className='grid gap-3 sm:grid-cols-2'>
      <div className='sm:col-span-2'>
        <ExerciseWizardThumbnailOrientation
          active={exerciseThumbnailOrientationFor({ width, height })}
          disabled={disabled}
          onSelect={(orientation) => {
            const preset = EXERCISE_THUMBNAIL_ORIENTATION_PRESETS[orientation]
            form.setValue('width', preset.width, { shouldValidate: true })
            form.setValue('height', preset.height, { shouldValidate: true })
          }}
        />
      </div>
      <FormInput
        control={control}
        name='timestampSec'
        label='Timestamp (seconds)'
        type='number'
        min={0}
        step='0.1'
        disabled={disabled}
      />
      <div className='grid grid-cols-2 gap-3'>
        <FormInput
          control={control}
          name='width'
          label='Width'
          type='number'
          min={1}
          max={EXERCISE_THUMBNAIL_MAX_DIMENSION}
          disabled={disabled}
        />
        <FormInput
          control={control}
          name='height'
          label='Height'
          type='number'
          min={1}
          max={EXERCISE_THUMBNAIL_MAX_DIMENSION}
          disabled={disabled}
        />
      </div>
      <FormSelect
        control={control}
        name='format'
        label='Output format'
        disabled={disabled}
      >
        {EXERCISE_THUMBNAIL_FORMATS.map((option) => (
          <SelectItem key={option} value={option}>
            {option.toUpperCase()}
          </SelectItem>
        ))}
      </FormSelect>
      <FormInput
        control={control}
        name='quality'
        label='Quality (JPG/WEBP only)'
        type='number'
        min={1}
        max={100}
        disabled={disabled || format === 'png'}
      />
    </div>
  )
}
