'use client'

import { Button } from '@/components/ui/button'
import { notify } from '@/lib/notify'
import { useSetBlogPostShowOnHome } from '@virtality/react-query'
import { House } from 'lucide-react'
import type { BlogPostListItem } from './blog-post-list-item'

/** Puts a published Post or News item on the home page strip, or takes it off. */
export function BlogPostHomeButton({ post }: { post: BlogPostListItem }) {
  const { mutateAsync: setShowOnHome, isPending } = useSetBlogPostShowOnHome()
  const title = post.title || 'Untitled'

  const toggle = async () => {
    try {
      await setShowOnHome({
        id: post.id,
        expectedVersion: post.version,
        showOnHome: !post.showOnHome,
      })
      notify.success(
        post.showOnHome
          ? `${title} no longer shows on the home page`
          : `${title} shows on the home page`,
      )
    } catch (error) {
      notify.error('Could not update the home page.', error)
    }
  }

  return (
    <Button
      type='button'
      size='sm'
      variant='outline'
      onClick={toggle}
      disabled={isPending}
    >
      <House className='size-4' />
      {post.showOnHome ? 'Hide from home' : 'Show on home'}
    </Button>
  )
}
