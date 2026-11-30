'use client'

import ContentSkeleton from '@/components/shared/content-skeleton'
import EmptyState from '@/components/shared/empty-state'
import ErrorState from '@/components/shared/error-state'
import { toQueryFailure } from '@/lib/query-failure'
import { BlogPostRow } from './blog-post-row'
import { Button } from '@/components/ui/button'
import { useBlogPosts, useCreateBlogDraft } from '@virtality/react-query'
import type { BlogPostKind, BlogPostStatus } from '@virtality/shared/types'
import { Loader2, Plus } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { notify } from '@/lib/notify'

const FILTERS: Array<{ id: 'all' | BlogPostStatus; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'draft', label: 'Drafts' },
  { id: 'published', label: 'Published' },
  { id: 'archived', label: 'Archived' },
]

const KIND_FILTERS: Array<{ id: 'all' | BlogPostKind; label: string }> = [
  { id: 'all', label: 'Blog & News' },
  { id: 'post', label: 'Blog' },
  { id: 'news', label: 'News' },
]

export function BlogPostsDashboard() {
  const router = useRouter()
  const [filter, setFilter] = useState<'all' | BlogPostStatus>('all')
  const [kindFilter, setKindFilter] = useState<'all' | BlogPostKind>('all')
  const status = filter === 'all' ? undefined : filter
  const postsQuery = useBlogPosts(status)
  const { data: posts, isLoading } = postsQuery
  const failure = toQueryFailure(postsQuery)
  const { mutateAsync: createDraft, isPending: isCreating } =
    useCreateBlogDraft()

  const sorted = useMemo(
    () =>
      (posts ?? []).filter((post) =>
        kindFilter === 'all' ? true : post.kind === kindFilter,
      ),
    [posts, kindFilter],
  )

  const handleCreate = async (kind: BlogPostKind) => {
    try {
      const draft = await createDraft({ kind })
      router.push(`/blog/${draft.id}`)
    } catch (err) {
      notify.error('Could not create draft.', err)
    }
  }

  if (isLoading) {
    return <ContentSkeleton variant='list' />
  }

  if (failure) {
    return (
      <ErrorState
        title="Couldn't load posts."
        error={failure.error}
        onRetry={failure.retry}
        isRetrying={failure.isRetrying}
      />
    )
  }

  return (
    <div className='space-y-6'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div className='flex flex-wrap gap-2'>
          {KIND_FILTERS.map((entry) => (
            <Button
              key={entry.id}
              type='button'
              size='sm'
              variant={kindFilter === entry.id ? 'default' : 'outline'}
              onClick={() => setKindFilter(entry.id)}
            >
              {entry.label}
            </Button>
          ))}
        </div>
        <div className='flex flex-wrap gap-2'>
          <Button
            type='button'
            variant='outline'
            onClick={() => handleCreate('post')}
            disabled={isCreating}
          >
            {isCreating ? (
              <Loader2 className='size-4 animate-spin' />
            ) : (
              <Plus className='size-4' />
            )}
            New post
          </Button>
          <Button
            type='button'
            onClick={() => handleCreate('news')}
            disabled={isCreating}
          >
            {isCreating ? (
              <Loader2 className='size-4 animate-spin' />
            ) : (
              <Plus className='size-4' />
            )}
            New news item
          </Button>
        </div>
      </div>

      <div className='flex flex-wrap gap-2'>
        {FILTERS.map((entry) => (
          <Button
            key={entry.id}
            type='button'
            size='sm'
            variant={filter === entry.id ? 'secondary' : 'ghost'}
            onClick={() => setFilter(entry.id)}
          >
            {entry.label}
          </Button>
        ))}
      </div>

      {sorted.length === 0 ? (
        <EmptyState
          title={
            filter === 'all' && kindFilter === 'all'
              ? 'No posts yet.'
              : 'Nothing in this filter.'
          }
          description={
            filter === 'all' && kindFilter === 'all'
              ? 'Create a post or a news item to start a draft.'
              : 'Pick another filter to see more.'
          }
        />
      ) : (
        <ul className='divide-border divide-y rounded-lg border'>
          {sorted.map((post) => (
            <BlogPostRow key={post.id} post={post} />
          ))}
        </ul>
      )}
    </div>
  )
}
