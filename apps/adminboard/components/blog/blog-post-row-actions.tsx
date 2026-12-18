'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Button } from '@/components/ui/button'
import { notify } from '@/lib/notify'
import {
  useArchiveBlogPost,
  useRestoreBlogPost,
  useSetBlogPostFeatured,
  useUnpublishBlogPost,
} from '@virtality/react-query'
import { Star } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { BlogPostHomeButton } from './blog-post-home-button'
import type { BlogPostListItem } from './blog-post-list-item'

/** Edit, feature, home page, unpublish, archive and restore for one post. */
export function BlogPostRowActions({ post }: { post: BlogPostListItem }) {
  const [confirming, setConfirming] = useState<'unpublish' | 'archive' | null>(
    null,
  )
  const { mutateAsync: archivePost } = useArchiveBlogPost()
  const { mutateAsync: restorePost, isPending: isRestoring } =
    useRestoreBlogPost()
  const { mutateAsync: unpublishPost } = useUnpublishBlogPost()
  const { mutateAsync: setFeatured, isPending: isFeaturing } =
    useSetBlogPostFeatured()
  const title = post.title || 'Untitled'
  const version = { id: post.id, expectedVersion: post.version }
  const isPublished = post.status === 'published'

  const toggleFeatured = async () => {
    try {
      await setFeatured({ ...version, featured: !post.featured })
      notify.success(
        post.featured ? `${title} is no longer featured` : `${title} featured`,
      )
    } catch (error) {
      notify.error('Could not update featured.', error)
    }
  }

  const handleRestore = async () => {
    try {
      await restorePost(version)
      notify.success(`${title} restored to draft`)
    } catch (error) {
      notify.error('Could not restore.', error)
    }
  }

  return (
    <div className='flex flex-wrap gap-2'>
      <Button asChild size='sm' variant='outline'>
        <Link href={`/blog/${post.id}`}>Edit</Link>
      </Button>
      {isPublished ? (
        <>
          <Button
            type='button'
            size='sm'
            variant='outline'
            onClick={toggleFeatured}
            disabled={isFeaturing}
          >
            <Star className='size-4' />
            {post.featured ? 'Unfeature' : 'Feature'}
          </Button>
          <BlogPostHomeButton post={post} />
          <Button
            type='button'
            size='sm'
            variant='outline'
            onClick={() => setConfirming('unpublish')}
          >
            Unpublish
          </Button>
        </>
      ) : null}
      {post.status === 'archived' ? (
        <Button
          type='button'
          size='sm'
          variant='outline'
          onClick={handleRestore}
          disabled={isRestoring}
        >
          Restore
        </Button>
      ) : (
        <Button
          type='button'
          size='sm'
          variant='outline'
          onClick={() => setConfirming('archive')}
        >
          Archive
        </Button>
      )}

      <ConfirmDialog
        open={confirming === 'unpublish'}
        onOpenChange={(open) => setConfirming(open ? 'unpublish' : null)}
        title='Unpublish post'
        description='Takes the post off the website and back to draft. Its link stops working until you publish again.'
        target={{ name: title, detail: `/${post.slug}` }}
        confirmLabel='Unpublish'
        destructive
        failureMessage='Could not unpublish.'
        onConfirm={async () => {
          await unpublishPost(version)
          notify.success(`${title} unpublished`)
        }}
      />
      <ConfirmDialog
        open={confirming === 'archive'}
        onOpenChange={(open) => setConfirming(open ? 'archive' : null)}
        title='Archive post'
        description={
          isPublished
            ? 'Takes the post off the website and moves it to Archived. Restore brings it back as a draft.'
            : 'Moves the draft to Archived. Restore brings it back.'
        }
        target={{ name: title, detail: `/${post.slug}` }}
        confirmLabel='Archive'
        destructive
        failureMessage='Could not archive.'
        onConfirm={async () => {
          await archivePost(version)
          notify.success(`${title} archived`)
        }}
      />
    </div>
  )
}
