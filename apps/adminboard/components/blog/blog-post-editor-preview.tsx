'use client'

import { BlogBodyPreview } from '@/components/blog/blog-body-preview'
import type { BlogPostEditorValues } from '@/lib/blog-post-editor-form'
import { useFormContext, useWatch } from 'react-hook-form'

/** The post as readers will see it, following every edit. */
export function BlogPostEditorPreview() {
  const { control } = useFormContext<BlogPostEditorValues>()
  const [title, excerpt, cover, coverFocusY, body] = useWatch({
    control,
    name: ['title', 'excerpt', 'cover', 'coverFocusY', 'body'],
  })

  return (
    <div className='space-y-3'>
      <h2 className='text-lg font-semibold'>Preview</h2>
      <BlogBodyPreview
        title={title}
        excerpt={excerpt}
        cover={cover}
        coverFocusY={coverFocusY}
        blocks={body}
      />
    </div>
  )
}
