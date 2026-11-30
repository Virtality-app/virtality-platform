'use client'

import ContentSkeleton from '@/components/shared/content-skeleton'
import EmptyState from '@/components/shared/empty-state'
import ErrorState from '@/components/shared/error-state'
import { Button } from '@/components/ui/button'
import { toQueryFailure } from '@/lib/query-failure'
import { useBlogPost } from '@virtality/react-query'
import Link from 'next/link'
import { BlogPostEditor } from './blog-post-editor'

type BlogPostEditorPageProps = {
  postId: string
}

export function BlogPostEditorPage({ postId }: BlogPostEditorPageProps) {
  const postQuery = useBlogPost(postId)
  const { data: post, isLoading, refetch } = postQuery
  const failure = toQueryFailure(postQuery)

  if (failure) {
    return (
      <ErrorState
        title="Couldn't load this post."
        error={failure.error}
        onRetry={failure.retry}
        isRetrying={failure.isRetrying}
      />
    )
  }

  if (!isLoading && !post) {
    return (
      <EmptyState
        title='Post not found.'
        description='It may have been deleted.'
        action={
          <Button asChild variant='outline'>
            <Link href='/blog'>Back to Blog & News</Link>
          </Button>
        }
      />
    )
  }

  if (isLoading || !post) {
    return <ContentSkeleton variant='form' count={5} />
  }

  return <BlogPostEditor key={post.id} post={post} refetch={refetch} />
}
