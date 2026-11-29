import PhotoStrip from '@/components/shared/photo-strip'
import { getPosts } from '../lib/posts'
import { formatPostDate } from '../lib/format'

/** Home section: the three newest Posts. Renders nothing without Posts. */
const LatestPosts = async () => {
  // The home page must render even when the blog API is down.
  const posts = await getPosts().catch(() => [])

  return (
    <PhotoStrip
      heading='Latest from the blog'
      section='posts'
      seeAllHref='/blog'
      seeAllLabel='See all posts'
      items={posts.slice(0, 3).map((post) => ({
        slug: post.slug,
        href: `/blog/${post.slug}`,
        title: post.title,
        cover: post.cover,
        coverFocusY: post.coverFocusY,
        dateLabel: formatPostDate(post.publishedAt),
      }))}
    />
  )
}

export default LatestPosts
