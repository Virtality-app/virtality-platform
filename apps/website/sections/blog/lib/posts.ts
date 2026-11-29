import {
  getCachedBlogPostBySlug,
  getCachedBlogPosts,
} from '@/lib/marketing-prefetch'
import type { ResolvedPost } from '../types'

/** Resolved Posts newest-first (published snapshot only), without News. */
export async function getPosts(): Promise<ResolvedPost[]> {
  return getCachedBlogPosts('post')
}

/** Any published kind, so a route can redirect to the other one. */
export async function getPostBySlug(
  slug: string,
): Promise<ResolvedPost | undefined> {
  const post = await getCachedBlogPostBySlug(slug)
  return post ?? undefined
}

/** Soft uniqueness: returns the first Featured Post when several are flagged. */
export async function getFeaturedPost(): Promise<ResolvedPost | undefined> {
  const posts = await getPosts()
  return posts.find((post) => post.featured)
}
