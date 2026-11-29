import type { PhotoTileItem } from '@/components/shared/photo-tile-item'
import type { ResolvedPost } from '../types'
import { formatPostDate } from './format'

/** A Post as a photo tile, dated by its publish date. */
export function toPostTile(post: ResolvedPost): PhotoTileItem {
  return {
    slug: post.slug,
    href: `/blog/${encodeURIComponent(post.slug)}`,
    title: post.title,
    excerpt: post.excerpt,
    cover: post.cover,
    coverFocusY: post.coverFocusY,
    dateLabel: formatPostDate(post.publishedAt),
  }
}
