import { describe, expect, it, vi } from 'vitest'
import type { BlogPostContent } from '../../types/blog.ts'
import {
  autosaveBlogPost,
  BlogConflictError,
  BlogValidationError,
  createBlogDraft,
  discardBlogPostChanges,
  getPublishedBlogPostBySlug,
  hasUnpublishedChanges,
  listPublishedBlogPosts,
  archiveBlogPost,
  publishBlogPost,
  setBlogPostShowOnHome,
  slugifyBlogTitle,
  unpublishBlogPost,
  type BlogAuthorRecord,
  type BlogPostRecord,
  type BlogPostUpdateData,
  type BlogStore,
} from './blog.ts'

const now = new Date('2026-08-12T12:00:00.000Z')

function createStore(initial?: {
  authors?: BlogAuthorRecord[]
  posts?: BlogPostRecord[]
}): BlogStore & { posts: BlogPostRecord[]; authors: BlogAuthorRecord[] } {
  const authors: BlogAuthorRecord[] = initial?.authors
    ? [...initial.authors]
    : [
        {
          id: 'virtality-team',
          name: 'Virtality',
          role: null,
          image: '/virtality_small_rounded.png',
          createdAt: now,
          updatedAt: now,
        },
      ]
  const posts: BlogPostRecord[] = initial?.posts ? [...initial.posts] : []

  return {
    authors,
    posts,
    listAuthors: vi.fn(async () => [...authors]),
    findAuthorById: vi.fn(
      async (id) => authors.find((author) => author.id === id) ?? null,
    ),
    listPosts: vi.fn(async () => [...posts]),
    findPostById: vi.fn(
      async (id) => posts.find((post) => post.id === id) ?? null,
    ),
    findPostBySlug: vi.fn(
      async (slug) => posts.find((post) => post.slug === slug) ?? null,
    ),
    createPost: vi.fn(async (data) => {
      const record: BlogPostRecord = {
        ...data,
        createdAt: now,
        updatedAt: now,
      }
      posts.push(record)
      return record
    }),
    updatePost: vi.fn(async (id, data: BlogPostUpdateData) => {
      const record = posts.find((post) => post.id === id)
      if (!record) {
        throw new Error('missing')
      }
      Object.assign(record, data, { updatedAt: now })
      return record
    }),
    clearFeaturedExcept: vi.fn(async (excludeId) => {
      for (const post of posts) {
        if (excludeId && post.id === excludeId) {
          continue
        }
        post.featured = false
        if (post.publishedSnapshot) {
          post.publishedSnapshot = {
            ...post.publishedSnapshot,
            featured: false,
          }
        }
      }
    }),
    createAuthor: vi.fn(async (data) => {
      const record: BlogAuthorRecord = {
        ...data,
        createdAt: now,
        updatedAt: now,
      }
      authors.push(record)
      return record
    }),
  }
}

function publishedRecord(
  overrides: Partial<BlogPostRecord> = {},
): BlogPostRecord {
  const snapshot: BlogPostContent = {
    slug: 'hello-world',
    title: 'Hello world',
    excerpt: 'An excerpt',
    cover: 'https://cdn.virtality.app/marketing/blogs/cover.png',
    authorId: 'virtality-team',
    publishedAt: '2026-08-01',
    featured: false,
    body: [{ kind: 'paragraph', text: 'Body copy.' }],
  }

  // The snapshot has no `kind`, like those published before kinds existed.
  return {
    id: 'post-1',
    status: 'published',
    kind: 'post',
    slug: snapshot.slug,
    title: snapshot.title,
    excerpt: snapshot.excerpt,
    cover: snapshot.cover,
    coverFocusY: null,
    authorId: snapshot.authorId,
    publishedAt: snapshot.publishedAt,
    featured: false,
    showOnHome: false,
    eventDate: null,
    location: null,
    body: snapshot.body,
    publishedSnapshot: snapshot,
    slugLocked: true,
    version: 3,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

describe('slugifyBlogTitle', () => {
  it('builds a lowercase hyphenated slug', () => {
    expect(slugifyBlogTitle('Hello, Virtality World!')).toBe(
      'hello-virtality-world',
    )
  })
})

describe('blog publish workflow', () => {
  it('creates a draft with a default author', async () => {
    const store = createStore()
    const draft = await createBlogDraft(store, {
      generateId: () => 'draft-id-12345678',
    })
    expect(draft.status).toBe('draft')
    expect(draft.authorId).toBe('virtality-team')
    expect(draft.slug.startsWith('untitled-')).toBe(true)
  })

  it('rejects stale autosave versions', async () => {
    const store = createStore({ posts: [publishedRecord()] })
    await expect(
      autosaveBlogPost(store, {
        id: 'post-1',
        expectedVersion: 1,
        title: 'Stale',
      }),
    ).rejects.toBeInstanceOf(BlogConflictError)
  })

  it('publishes working copy into the snapshot and locks the slug', async () => {
    const store = createStore({
      posts: [
        publishedRecord({
          status: 'draft',
          publishedSnapshot: null,
          slugLocked: false,
          version: 1,
        }),
      ],
    })

    const published = await publishBlogPost(store, {
      id: 'post-1',
      expectedVersion: 1,
    })

    expect(published.status).toBe('published')
    expect(published.slugLocked).toBe(true)
    expect(published.version).toBe(2)
  })

  it('requires a cover before publish', async () => {
    const store = createStore({
      posts: [
        publishedRecord({
          status: 'draft',
          cover: '',
          publishedSnapshot: null,
          slugLocked: false,
          version: 1,
        }),
      ],
    })

    await expect(
      publishBlogPost(store, { id: 'post-1', expectedVersion: 1 }),
    ).rejects.toBeInstanceOf(BlogValidationError)
  })

  it('unpublishes while keeping working copy edits', async () => {
    const store = createStore({
      posts: [
        publishedRecord({
          title: 'Edited title',
          version: 4,
        }),
      ],
    })

    const draft = await unpublishBlogPost(store, {
      id: 'post-1',
      expectedVersion: 4,
    })

    expect(draft.status).toBe('draft')
    expect(draft.title).toBe('Edited title')
    expect(draft.hasUnpublishedChanges).toBe(false)
  })

  it('discards working copy back to the published snapshot', async () => {
    const store = createStore({
      posts: [
        publishedRecord({
          title: 'Dirty title',
          version: 5,
        }),
      ],
    })

    expect(hasUnpublishedChanges(store.posts[0]!)).toBe(true)

    const restored = await discardBlogPostChanges(store, {
      id: 'post-1',
      expectedVersion: 5,
    })

    expect(restored.title).toBe('Hello world')
  })
})

describe('blog kinds', () => {
  it('creates a News draft when asked', async () => {
    const store = createStore()
    const draft = await createBlogDraft(
      store,
      { generateId: () => 'draft-id-12345678' },
      'news',
    )
    expect(draft.kind).toBe('news')
    expect(draft.status).toBe('draft')
  })

  it('reads a snapshot without a kind as an unchanged Post', async () => {
    const store = createStore({ posts: [publishedRecord()] })

    expect(hasUnpublishedChanges(store.posts[0]!)).toBe(false)
    const [post] = await listPublishedBlogPosts(store)
    expect(post?.kind).toBe('post')
  })

  it('moves a Post to News on the next publish', async () => {
    const store = createStore({ posts: [publishedRecord()] })

    const saved = await autosaveBlogPost(store, {
      id: 'post-1',
      expectedVersion: 3,
      kind: 'news',
      eventDate: '2026-06-17',
      location: '  Athens, GR ',
    })
    expect(saved.kind).toBe('news')
    expect(saved.location).toBe('Athens, GR')
    expect(saved.hasUnpublishedChanges).toBe(true)

    // Still a Post on the site until it is published.
    expect(await listPublishedBlogPosts(store, 'news')).toHaveLength(0)

    await publishBlogPost(store, { id: 'post-1', expectedVersion: 4 })

    expect(await listPublishedBlogPosts(store, 'post')).toHaveLength(0)
    const [news] = await listPublishedBlogPosts(store, 'news')
    expect(news).toMatchObject({
      kind: 'news',
      eventDate: '2026-06-17',
      location: 'Athens, GR',
    })
    // The slug lookup finds it whatever the kind, so /blog can redirect.
    expect((await getPublishedBlogPostBySlug(store, 'hello-world'))?.kind).toBe(
      'news',
    )
  })

  it('keeps event fields out of a Post snapshot', async () => {
    const store = createStore({
      posts: [
        publishedRecord({
          status: 'draft',
          publishedSnapshot: null,
          slugLocked: false,
          version: 1,
          eventDate: '2026-06-17',
          location: 'Athens, GR',
        }),
      ],
    })

    await publishBlogPost(store, { id: 'post-1', expectedVersion: 1 })

    const [post] = await listPublishedBlogPosts(store)
    expect(post?.eventDate).toBeUndefined()
    expect(post?.location).toBeUndefined()
    expect(hasUnpublishedChanges(store.posts[0]!)).toBe(false)
  })

  it('clears an event field saved as an empty string', async () => {
    const store = createStore({
      posts: [publishedRecord({ kind: 'news', location: 'Athens, GR' })],
    })

    const saved = await autosaveBlogPost(store, {
      id: 'post-1',
      expectedVersion: 3,
      location: '',
    })
    expect(saved.location).toBeNull()
  })

  it('rejects an event date that is not YYYY-MM-DD', async () => {
    const store = createStore({ posts: [publishedRecord()] })

    await expect(
      autosaveBlogPost(store, {
        id: 'post-1',
        expectedVersion: 3,
        eventDate: '17/06/2026',
      }),
    ).rejects.toBeInstanceOf(BlogValidationError)
  })

  it('discards a kind change back to the published kind', async () => {
    const store = createStore({
      posts: [publishedRecord({ kind: 'news', version: 5 })],
    })

    const restored = await discardBlogPostChanges(store, {
      id: 'post-1',
      expectedVersion: 5,
    })
    expect(restored.kind).toBe('post')
  })
})

describe('show on home', () => {
  /** Published items of one kind, each with its own id and slug. */
  function published(count: number, overrides: Partial<BlogPostRecord> = {}) {
    return Array.from({ length: count }, (_, index) =>
      publishedRecord({
        id: `post-${index + 1}`,
        slug: `post-${index + 1}`,
        ...overrides,
      }),
    )
  }

  it('picks a published item without a republish', async () => {
    const store = createStore({ posts: [publishedRecord()] })

    const picked = await setBlogPostShowOnHome(store, {
      id: 'post-1',
      expectedVersion: 3,
      showOnHome: true,
    })

    expect(picked.showOnHome).toBe(true)
    expect(picked.hasUnpublishedChanges).toBe(false)
    const [listed] = await listPublishedBlogPosts(store, 'post')
    expect(listed?.showOnHome).toBe(true)
  })

  it('refuses a draft', async () => {
    const store = createStore({
      posts: published(1, { status: 'draft', publishedSnapshot: null }),
    })

    await expect(
      setBlogPostShowOnHome(store, {
        id: 'post-1',
        expectedVersion: 3,
        showOnHome: true,
      }),
    ).rejects.toThrow('Only published posts can show on the home page.')
  })

  it('refuses a fourth pick of the same kind', async () => {
    const posts = published(4)
    for (const post of posts.slice(0, 3)) post.showOnHome = true
    const store = createStore({ posts })

    await expect(
      setBlogPostShowOnHome(store, {
        id: 'post-4',
        expectedVersion: 3,
        showOnHome: true,
      }),
    ).rejects.toThrow(
      'The home page already shows 3 blog posts. Hide one first.',
    )
  })

  it('counts Posts and News separately', async () => {
    const posts = [
      ...published(3, { showOnHome: true }),
      publishedRecord({
        id: 'news-1',
        slug: 'news-1',
        kind: 'news',
        publishedSnapshot: {
          ...publishedRecord().publishedSnapshot!,
          kind: 'news',
          slug: 'news-1',
        },
      }),
    ]
    const store = createStore({ posts })

    const picked = await setBlogPostShowOnHome(store, {
      id: 'news-1',
      expectedVersion: 3,
      showOnHome: true,
    })
    expect(picked.showOnHome).toBe(true)
  })

  it('counts an item by its published kind, not an unpublished kind edit', async () => {
    const posts = [
      ...published(3, { showOnHome: true }),
      // Published as a Post, edited to News but not republished.
      publishedRecord({ id: 'post-4', slug: 'post-4', kind: 'news' }),
    ]
    const store = createStore({ posts })

    await expect(
      setBlogPostShowOnHome(store, {
        id: 'post-4',
        expectedVersion: 3,
        showOnHome: true,
      }),
    ).rejects.toThrow('already shows 3 blog posts')
  })

  it('always lets you hide an item', async () => {
    const store = createStore({ posts: published(4, { showOnHome: true }) })

    const hidden = await setBlogPostShowOnHome(store, {
      id: 'post-4',
      expectedVersion: 3,
      showOnHome: false,
    })
    expect(hidden.showOnHome).toBe(false)
  })

  it('clears the pick on unpublish and archive', async () => {
    const store = createStore({ posts: published(2, { showOnHome: true }) })

    const unpublished = await unpublishBlogPost(store, {
      id: 'post-1',
      expectedVersion: 3,
    })
    const archived = await archiveBlogPost(store, {
      id: 'post-2',
      expectedVersion: 3,
    })
    expect(unpublished.showOnHome).toBe(false)
    expect(archived.showOnHome).toBe(false)
  })
})
