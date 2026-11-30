'use client'

import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { FormInput } from '@/components/ui/form'
import type { MosaicAddMediaFormValues } from '@/lib/mosaic-add-media-form'
import { useFieldArray, useFormContext, useFormState } from 'react-hook-form'
import { SelectedMediaPreview } from './mosaic-selected-media-preview'

/** The picked or uploaded media, each with its own alt text field. */
export function MosaicPendingMediaList() {
  const { control } = useFormContext<MosaicAddMediaFormValues>()
  const { fields } = useFieldArray({ control, name: 'items' })
  const { errors } = useFormState({ control, name: 'items' })
  const listError = errors.items?.message ?? errors.items?.root?.message

  return (
    <Field data-invalid={Boolean(listError)}>
      <FieldLabel id='mosaic-pending-media' required>
        Media
      </FieldLabel>
      {fields.length === 0 ? (
        <p
          aria-labelledby='mosaic-pending-media'
          className='text-muted-foreground text-sm'
        >
          Nothing selected yet.
        </p>
      ) : (
        <ul
          aria-labelledby='mosaic-pending-media'
          className='max-h-64 space-y-3 overflow-y-auto'
        >
          {fields.map((item, index) => (
            <li
              key={item.id}
              className='flex items-start gap-3 rounded-lg border p-3'
            >
              <SelectedMediaPreview selection={item} alt={item.alt} />
              <div className='min-w-0 flex-1 space-y-2'>
                <p
                  className='text-muted-foreground truncate font-mono text-xs'
                  title={item.objectKey}
                >
                  {item.objectKey}
                </p>
                <FormInput
                  control={control}
                  name={`items.${index}.alt`}
                  label='Alt text'
                  placeholder='Accessible description of the media'
                  required
                />
              </div>
            </li>
          ))}
        </ul>
      )}
      <FieldError>{listError}</FieldError>
    </Field>
  )
}
