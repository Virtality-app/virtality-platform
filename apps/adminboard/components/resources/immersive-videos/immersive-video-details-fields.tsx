'use client'

import { FormInput, FormSelect, FormTextarea } from '@/components/ui/form'
import { SelectItem } from '@/components/ui/select'
import type { ImmersiveVideoAdminRow } from '@/lib/immersive-video-admin-row'
import type { ImmersiveVideoDetailsValues } from '@/lib/immersive-video-forms'
import { notify } from '@/lib/notify'
import { useUpdateImmersiveVideo } from '@virtality/react-query'
import { useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'

const SAVE_DELAY_MS = 500

const isDetailsField = (
  name: string | undefined,
): name is keyof ImmersiveVideoDetailsValues =>
  name === 'title' || name === 'activity' || name === 'description'

const detailsOf = (
  row: ImmersiveVideoAdminRow,
): ImmersiveVideoDetailsValues => ({
  title: row.title,
  activity: row.activity,
  description: row.description ?? '',
})

/**
 * Title, activity and description. Changes save after a short pause, so
 * there is no Save button. Key this by the video's id.
 */
export function ImmersiveVideoDetailsFields({
  row,
}: {
  row: ImmersiveVideoAdminRow
}) {
  const { mutate: updateVideo } = useUpdateImmersiveVideo()
  const form = useForm<ImmersiveVideoDetailsValues>({
    defaultValues: detailsOf(row),
  })
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Follow server changes to the row, keeping anything being typed.
  useEffect(() => {
    form.reset(detailsOf(row), { keepDirtyValues: true })
  }, [row.title, row.activity, row.description]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return form.subscribe({
      formState: { values: true },
      callback: ({ values, name }) => {
        if (!values || !isDetailsField(name)) return
        if (timer.current) clearTimeout(timer.current)
        timer.current = setTimeout(() => {
          // All three go together, so a quick edit to a second field
          // can't cancel the first one's save.
          updateVideo(
            { id: row.id, ...form.getValues() },
            {
              onSuccess: () => form.reset(form.getValues()),
              onError: (error) => notify.error('Failed to save', error),
            },
          )
        }, SAVE_DELAY_MS)
      },
    })
  }, [form, row.id, updateVideo])

  return (
    <>
      <FormInput control={form.control} name='title' label='Title' />
      <FormSelect control={form.control} name='activity' label='Activity'>
        <SelectItem value='CYCLING'>Cycling</SelectItem>
        <SelectItem value='WALKING'>Walking</SelectItem>
      </FormSelect>
      <FormTextarea
        control={form.control}
        name='description'
        label='Description'
      />
    </>
  )
}
