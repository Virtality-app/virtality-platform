import type {
  BlogPostAdminDetail,
  BlogPostKind,
  BodyBlock,
} from '@virtality/shared/types'
import { z } from 'zod/v4'

/**
 * The blog editor's fields. Everything autosaves as it changes; the schema
 * only runs before Publish, so a draft can be half-written.
 */
export const blogPostEditorSchema = z.object({
  title: z.string().refine((title) => title.trim() !== '', {
    error: 'Enter a title before publishing',
  }),
  slug: z.string().refine((slug) => slug.trim() !== '', {
    error: 'Enter a slug before publishing',
  }),
  excerpt: z.string(),
  cover: z.string(),
  coverFocusY: z.number(),
  authorId: z.string(),
  publishedAt: z.string(),
  kind: z.custom<BlogPostKind>(),
  eventDate: z.string(),
  location: z.string(),
  body: z.custom<BodyBlock[]>(),
})

export type BlogPostEditorValues = z.input<typeof blogPostEditorSchema>

export function toBlogPostEditorValues(
  post: BlogPostAdminDetail,
): BlogPostEditorValues {
  return {
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    cover: post.cover,
    coverFocusY: post.coverFocusY ?? 50,
    authorId: post.authorId,
    publishedAt: post.publishedAt ?? '',
    kind: post.kind,
    eventDate: post.eventDate ?? '',
    location: post.location ?? '',
    body: post.body,
  }
}

/** The autosave payload: blank optional fields become null. */
export function toBlogAutosaveFields(values: BlogPostEditorValues) {
  return {
    ...values,
    publishedAt: values.publishedAt || null,
    eventDate: values.eventDate || null,
    location: values.location || null,
  }
}

export function isBlogConflictError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false
  }
  return (
    error.message.includes('updated elsewhere') ||
    error.name === 'CONFLICT' ||
    /conflict/i.test(error.message)
  )
}
