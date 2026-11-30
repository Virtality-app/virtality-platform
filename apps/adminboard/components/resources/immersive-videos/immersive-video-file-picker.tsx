'use client'

import { Form, FormFileInput, FormSelect } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import { SelectItem } from '@/components/ui/select'
import { useZodForm } from '@/components/ui/use-zod-form'
import {
  IMMERSIVE_VIDEO_FILE_KINDS,
  immersiveVideoFileKindSpec,
  type ImmersiveVideoFileKind,
} from '@/lib/immersive-video-file-kind'
import {
  IMMERSIVE_VIDEO_FILE_DEFAULTS,
  immersiveVideoFileFormSchema,
} from '@/lib/immersive-video-forms'
import type { ReactNode } from 'react'
import { useWatch } from 'react-hook-form'
import type { z } from 'zod/v4'

export type ImmersiveVideoPickedFile = {
  file: File
  kind: ImmersiveVideoFileKind
  /** What was typed in the Video ID field, trimmed. Blank when not shown. */
  videoId: string
}

/**
 * Kind selector plus a file input whose accept filter follows the kind.
 * Picking a file only stages it; `onPicked` fires from the Upload button so
 * an admin can still change their mind before bytes move. `idField`, when
 * given, renders above the file and edits the form's `videoId`.
 */
export function ImmersiveVideoFilePicker({
  onPicked,
  idField,
}: {
  onPicked: (picked: ImmersiveVideoPickedFile) => void
  idField?: ReactNode
}) {
  const form = useZodForm(immersiveVideoFileFormSchema, {
    defaultValues: IMMERSIVE_VIDEO_FILE_DEFAULTS,
  })
  const kind = useWatch({ control: form.control, name: 'kind' })
  const spec = immersiveVideoFileKindSpec(kind)

  const onSubmit = ({
    file,
    kind,
    videoId,
  }: z.output<typeof immersiveVideoFileFormSchema>) => {
    if (file) onPicked({ file, kind, videoId })
  }

  return (
    <Form form={form} onSubmit={onSubmit} className='space-y-4'>
      {idField}
      <FormSelect control={form.control} name='kind' label='File kind' required>
        {IMMERSIVE_VIDEO_FILE_KINDS.map((option) => (
          <SelectItem key={option} value={option}>
            {immersiveVideoFileKindSpec(option).label}
          </SelectItem>
        ))}
      </FormSelect>
      {/* Keyed by kind so the browser's file input clears on a kind change. */}
      <FormFileInput
        key={kind}
        control={form.control}
        name='file'
        label='File'
        description={spec.hint}
        accept={spec.accept}
        required
      />
      <FormSubmitButton>Upload</FormSubmitButton>
    </Form>
  )
}
