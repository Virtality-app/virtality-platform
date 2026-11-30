'use client'

import PageHeader from '@/components/layout/page-header'
import { BLOG_UPLOAD_PREFIX } from '@/lib/blog'
import type { BlogPostAdminDetail } from '@virtality/shared/types'
import { FormProvider, useWatch } from 'react-hook-form'
import { BlogPostEditorActions } from './blog-post-editor-actions'
import { BlogPostEditorFields } from './blog-post-editor-fields'
import { BlogPostEditorPreview } from './blog-post-editor-preview'
import { useBlogPostEditor, type BlogSaveState } from './use-blog-post-editor'

const SAVE_STATE_LABELS: Record<BlogSaveState, string> = {
  idle: 'Autosave on',
  saving: 'Saving…',
  saved: 'Saved',
  error: 'Save error',
}

type BlogPostEditorProps = {
  post: BlogPostAdminDetail
  refetch: () => Promise<{ data?: BlogPostAdminDetail }>
}

/**
 * Edit one post. The fields autosave, so this is a FormProvider and not a
 * `<form>`: there is nothing to submit, and Enter must not publish.
 */
export function BlogPostEditor({ post, refetch }: BlogPostEditorProps) {
  const { form, saveState, actions } = useBlogPostEditor(post, refetch)
  const [title, slug, kind] = useWatch({
    control: form.control,
    name: ['title', 'slug', 'kind'],
  })

  return (
    <FormProvider {...form}>
      <div className='flex flex-col gap-6'>
        <PageHeader
          breadcrumbs={[{ label: 'Blog & News', href: '/blog' }]}
          title={kind === 'news' ? 'Edit news item' : 'Edit post'}
          description={
            <>
              Status: {post.status}
              {post.hasUnpublishedChanges ? ' · unpublished edits' : ''}
              {' · '}
              {SAVE_STATE_LABELS[saveState]}
            </>
          }
          actions={
            <BlogPostEditorActions
              title={title}
              slug={slug}
              status={post.status}
              hasUnpublishedChanges={post.hasUnpublishedChanges}
              onDiscard={actions.discard}
              onUnpublish={actions.unpublish}
              onPublish={actions.publish}
            />
          }
        />

        <div className='grid gap-8 lg:grid-cols-2'>
          <BlogPostEditorFields slugLocked={post.slugLocked} />
          <BlogPostEditorPreview />
        </div>

        {/* Prefixed uploads are managed in Bucket under marketing/blogs */}
        <span className='sr-only'>{BLOG_UPLOAD_PREFIX}</span>
      </div>
    </FormProvider>
  )
}
