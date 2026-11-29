import { getCachedBlogPosts } from '@/lib/marketing-prefetch'
import { formatPostDate, type ResolvedPost } from '@/sections/blog'
import type { PhotoTileItem } from '@/components/shared/photo-tile-item'

/** Published News newest first. */
export async function getNews(): Promise<ResolvedPost[]> {
  return getCachedBlogPosts('news')
}

/** A News item as a photo tile: the event date when set, else the publish date. */
export function toNewsTile(item: ResolvedPost): PhotoTileItem {
  return {
    slug: item.slug,
    href: `/news/${encodeURIComponent(item.slug)}`,
    title: item.title,
    excerpt: item.excerpt,
    cover: item.cover,
    coverFocusY: item.coverFocusY,
    dateLabel: formatPostDate(item.eventDate ?? item.publishedAt),
    place: item.location,
  }
}
