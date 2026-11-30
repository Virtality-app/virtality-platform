'use client'

import { FormField, FormInput } from '@/components/ui/form'
import { BLOG_KIND_LABELS } from '@/lib/blog'
import type { BlogPostEditorValues } from '@/lib/blog-post-editor-form'
import type { BlogPostKind } from '@virtality/shared/types'
import { useFormContext, useWatch } from 'react-hook-form'

/** Where the post appears, plus the event fields that only News shows. */
export function BlogKindFields() {
  const { control } = useFormContext<BlogPostEditorValues>()
  const kind = useWatch({ control, name: 'kind' })

  return (
    <div className='space-y-4 rounded-md border p-4'>
      <FormField
        control={control}
        name='kind'
        label='Shows on'
        description='Takes effect when you publish. The old link redirects to the new page.'
      >
        {(field) => (
          <select
            {...field}
            className='border-input bg-background h-9 w-full rounded-md border px-3 text-sm'
          >
            {(Object.keys(BLOG_KIND_LABELS) as BlogPostKind[]).map((value) => (
              <option key={value} value={value}>
                {BLOG_KIND_LABELS[value]}
              </option>
            ))}
          </select>
        )}
      </FormField>

      {kind === 'news' ? (
        <div className='grid gap-4 sm:grid-cols-2'>
          <FormInput
            control={control}
            name='eventDate'
            label='Event date'
            description='Optional.'
            type='date'
          />
          <FormInput
            control={control}
            name='location'
            label='Location'
            description='Optional.'
            placeholder='Athens, GR'
          />
        </div>
      ) : null}
    </div>
  )
}
