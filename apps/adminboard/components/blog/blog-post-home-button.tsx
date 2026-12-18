'use client'

import { Button } from '@/components/ui/button'
import { notify } from '@/lib/notify'
import { cn } from '@/lib/utils'
import { useSetBlogPostShowOnHome } from '@virtality/react-query'
import { Check, House } from 'lucide-react'
import type { BlogPostListItem } from './blog-post-list-item'

/**
 * Puts a published Post or News item on the home page strip, or takes it off.
 * While on, the button is green (Success) so picked rows stand out.
 */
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
      aria-pressed={post.showOnHome}
      title={post.showOnHome ? 'Hide from the home page' : undefined}
      className={cn(
        post.showOnHome &&
          'bg-success text-background hover:bg-success/90 hover:text-background dark:bg-success dark:hover:bg-success/90 border-transparent dark:border-transparent',
      )}
    >
      {post.showOnHome ? (
        <Check className='size-4' />
      ) : (
        <House className='size-4' />
      )}
      {post.showOnHome ? 'On home page' : 'Show on home'}
    </Button>
  )
}
