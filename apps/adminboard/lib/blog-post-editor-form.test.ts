import { describe, expect, it } from 'vitest'
import {
  blogPostEditorSchema,
  isBlogConflictError,
  toBlogAutosaveFields,
  type BlogPostEditorValues,
} from './blog-post-editor-form'

const values: BlogPostEditorValues = {
  title: 'Spring update',
  slug: 'spring-update',
  excerpt: '',
  cover: '',
  coverFocusY: 50,
  authorId: 'a1',
  publishedAt: '',
  kind: 'blog' as BlogPostEditorValues['kind'],
  eventDate: '',
  location: '',
  body: [],
}

describe('blog post editor form', () => {
  it('sends blank optional fields as null', () => {
    expect(toBlogAutosaveFields(values)).toMatchObject({
      publishedAt: null,
      eventDate: null,
      location: null,
    })
  })

  it('needs a title and slug to publish', () => {
    const result = blogPostEditorSchema.safeParse({
      ...values,
      title: ' ',
      slug: '',
    })
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([
      'Enter a title before publishing',
      'Enter a slug before publishing',
    ])
  })

  it('recognises version conflicts', () => {
    expect(isBlogConflictError(new Error('Post was updated elsewhere'))).toBe(
      true,
    )
    expect(isBlogConflictError(new Error('Network down'))).toBe(false)
  })
})
