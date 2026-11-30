'use client'

import { BlogBodyEditor } from '@/components/blog/blog-body-editor'
import { Button } from '@/components/ui/button'
import { FormField, FormInput, FormTextarea } from '@/components/ui/form'
import type { BlogPostEditorValues } from '@/lib/blog-post-editor-form'
import { useBlogAuthors } from '@virtality/react-query'
import { slugifyBlogTitle } from '@virtality/shared/utils'
import { useFormContext, useWatch } from 'react-hook-form'
import { BlogCoverField } from './blog-cover-field'
import { BlogKindFields } from './blog-kind-fields'

/** Every field of the post being edited, left of the preview. */
export function BlogPostEditorFields({ slugLocked }: { slugLocked: boolean }) {
  const { control, getValues, setValue } =
    useFormContext<BlogPostEditorValues>()
  const body = useWatch({ control, name: 'body' })
  const { data: authors } = useBlogAuthors()

  return (
    <div className='space-y-5'>
      <FormInput control={control} name='title' label='Title' required />

      <div className='space-y-2'>
        <FormInput
          control={control}
          name='slug'
          label='Slug'
          description={slugLocked ? 'Locked after first publish.' : undefined}
          disabled={slugLocked}
          required
        />
        {!slugLocked ? (
          <Button
            type='button'
            size='sm'
            variant='outline'
            onClick={() =>
              setValue('slug', slugifyBlogTitle(getValues('title')), {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
          >
            Generate from title
          </Button>
        ) : null}
      </div>

      <FormTextarea control={control} name='excerpt' label='Excerpt' rows={3} />

      <BlogCoverField />

      <div className='grid gap-4 sm:grid-cols-2'>
        <FormField control={control} name='authorId' label='Author'>
          {(field) => (
            <select
              {...field}
              className='border-input bg-background h-9 w-full rounded-md border px-3 text-sm'
            >
              {(authors ?? []).map((author) => (
                <option key={author.id} value={author.id}>
                  {author.name}
                </option>
              ))}
            </select>
          )}
        </FormField>
        <FormInput
          control={control}
          name='publishedAt'
          label='Published date'
          type='date'
        />
      </div>

      <BlogKindFields />

      <BlogBodyEditor
        blocks={body}
        onChange={(next) => setValue('body', next, { shouldDirty: true })}
      />
    </div>
  )
}
