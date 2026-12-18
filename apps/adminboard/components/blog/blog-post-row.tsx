import { BLOG_STATUS_LABELS } from '@/lib/blog'
import { Badge } from '@virtality/ui/components/badge'
import Link from 'next/link'
import type { BlogPostListItem } from './blog-post-list-item'
import { BlogPostRowActions } from './blog-post-row-actions'

/** One post in the Blog & News list: title, status badges and actions. */
export function BlogPostRow({ post }: { post: BlogPostListItem }) {
  return (
    <li className='flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between'>
      <div className='min-w-0 space-y-1'>
        <div className='flex flex-wrap items-center gap-2'>
          <Link
            href={`/blog/${post.id}`}
            className='truncate font-medium hover:underline'
          >
            {post.title || 'Untitled'}
          </Link>
          <Badge variant='secondary'>{BLOG_STATUS_LABELS[post.status]}</Badge>
          {post.kind === 'news' ? <Badge variant='outline'>News</Badge> : null}
          {post.featured ? <Badge variant='outline'>Featured</Badge> : null}
          {post.showOnHome ? (
            <Badge
              variant='outline'
              className='border-success-border bg-success-soft text-success-foreground'
            >
              Home page
            </Badge>
          ) : null}
          {post.hasUnpublishedChanges ? (
            <Badge variant='outline'>Unpublished edits</Badge>
          ) : null}
        </div>
        <p className='text-muted-foreground truncate text-sm'>
          /{post.slug}
          {post.publishedAt ? ` · ${post.publishedAt}` : ''}
        </p>
      </div>
      <BlogPostRowActions post={post} />
    </li>
  )
}
