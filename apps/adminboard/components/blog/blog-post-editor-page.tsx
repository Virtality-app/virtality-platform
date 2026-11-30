'use client'

import ContentSkeleton from '@/components/shared/content-skeleton'
import EmptyState from '@/components/shared/empty-state'
import ErrorState from '@/components/shared/error-state'
import { toQueryFailure } from '@/lib/query-failure'
import { BlogBodyEditor } from '@/components/blog/blog-body-editor'
import { BlogBodyPreview } from '@/components/blog/blog-body-preview'
import { BlogKindFields } from '@/components/blog/blog-kind-fields'
import { BucketObjectPickerDialog } from '@/components/email/bucket-object-picker-dialog'
import PageHeader from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import { BLOG_UPLOAD_PREFIX } from '@/lib/blog'
import { getErrorMessage } from '@/lib/get-error-message'
import { Input } from '@virtality/ui/components/input'
import { Label } from '@virtality/ui/components/label'
import { Textarea } from '@virtality/ui/components/textarea'
import {
  useAutosaveBlogPost,
  useBlogAuthors,
  useBlogPost,
  useDiscardBlogPostChanges,
  usePublishBlogPost,
  useUnpublishBlogPost,
} from '@virtality/react-query'
import { slugifyBlogTitle, bucketCdnUrl } from '@virtality/shared/utils'
import type {
  BlogPostAdminDetail,
  BlogPostKind,
  BodyBlock,
} from '@virtality/shared/types'
import { Loader2 } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

type BlogPostEditorPageProps = {
  postId: string
}

type EditorState = {
  title: string
  slug: string
  excerpt: string
  cover: string
  coverFocusY: number
  authorId: string
  publishedAt: string
  kind: BlogPostKind
  eventDate: string
  location: string
  body: BodyBlock[]
  version: number
}

function toEditorState(post: BlogPostAdminDetail): EditorState {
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
    version: post.version,
  }
}

/** The autosave payload for the editor's fields. */
function toAutosaveFields(state: EditorState) {
  return {
    title: state.title,
    slug: state.slug,
    excerpt: state.excerpt,
    cover: state.cover,
    coverFocusY: state.coverFocusY,
    authorId: state.authorId,
    publishedAt: state.publishedAt || null,
    kind: state.kind,
    eventDate: state.eventDate || null,
    location: state.location || null,
    body: state.body,
  }
}

function isConflictError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false
  }
  return (
    error.message.includes('updated elsewhere') ||
    error.name === 'CONFLICT' ||
    /conflict/i.test(error.message)
  )
}

export function BlogPostEditorPage({ postId }: BlogPostEditorPageProps) {
  const postQuery = useBlogPost(postId)
  const { data: post, isLoading, refetch } = postQuery
  const failure = toQueryFailure(postQuery)
  const { data: authors } = useBlogAuthors()
  const { mutateAsync: autosave } = useAutosaveBlogPost()
  const { mutateAsync: publish, isPending: isPublishing } = usePublishBlogPost()
  const { mutateAsync: unpublish, isPending: isUnpublishing } =
    useUnpublishBlogPost()
  const { mutateAsync: discard, isPending: isDiscarding } =
    useDiscardBlogPostChanges()

  const [state, setState] = useState<EditorState | null>(null)
  const [saveState, setSaveState] = useState<
    'idle' | 'saving' | 'saved' | 'error'
  >('idle')
  const [coverPickerOpen, setCoverPickerOpen] = useState(false)
  const hydratedId = useRef<string | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const stateRef = useRef<EditorState | null>(null)

  useEffect(() => {
    stateRef.current = state
  }, [state])

  useEffect(() => {
    if (!post) {
      return
    }
    if (hydratedId.current === post.id && state) {
      return
    }
    hydratedId.current = post.id
    setState(toEditorState(post))
  }, [post, state])

  const queueAutosave = (next: EditorState, force = false) => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }
    debounceRef.current = setTimeout(async () => {
      setSaveState('saving')
      try {
        const saved = await autosave({
          id: postId,
          expectedVersion: next.version,
          force,
          ...toAutosaveFields(next),
        })
        setState((current) =>
          current
            ? {
                ...current,
                version: saved.version,
              }
            : current,
        )
        setSaveState('saved')
      } catch (err) {
        setSaveState('error')
        if (isConflictError(err)) {
          toast.error('This post was updated elsewhere. Reload or overwrite.', {
            action: {
              label: 'Reload',
              onClick: () => {
                hydratedId.current = null
                void refetch()
              },
            },
          })
          toast.message('Or overwrite your version onto the server.', {
            action: {
              label: 'Overwrite',
              onClick: () => {
                const latest = stateRef.current
                if (!latest) {
                  return
                }
                queueAutosave(latest, true)
              },
            },
          })
          return
        }
        toast.error(getErrorMessage(err, 'Autosave failed.'))
      }
    }, 800)
  }

  const patchState = (patch: Partial<EditorState>) => {
    setState((current) => {
      if (!current) {
        return current
      }
      const next = { ...current, ...patch }
      queueAutosave(next)
      return next
    })
  }

  if (failure) {
    return (
      <ErrorState
        title="Couldn't load this post."
        error={failure.error}
        onRetry={failure.retry}
        isRetrying={failure.isRetrying}
      />
    )
  }

  if (!isLoading && !post) {
    return (
      <EmptyState
        title='Post not found.'
        description='It may have been deleted.'
        action={
          <Button asChild variant='outline'>
            <Link href='/blog'>Back to Blog & News</Link>
          </Button>
        }
      />
    )
  }

  if (isLoading || !post || !state) {
    return <ContentSkeleton variant='form' count={5} />
  }

  const slugLocked = post.slugLocked

  return (
    <div className='flex flex-col gap-6'>
      <PageHeader
        breadcrumbs={[{ label: 'Blog & News', href: '/blog' }]}
        title={state.kind === 'news' ? 'Edit news item' : 'Edit post'}
        description={
          <>
            Status: {post.status}
            {post.hasUnpublishedChanges ? ' · unpublished edits' : ''}
            {' · '}
            {saveState === 'saving'
              ? 'Saving…'
              : saveState === 'saved'
                ? 'Saved'
                : saveState === 'error'
                  ? 'Save error'
                  : 'Autosave on'}
          </>
        }
        actions={
          <>
            {post.status === 'published' && post.hasUnpublishedChanges ? (
              <Button
                type='button'
                variant='outline'
                disabled={isDiscarding}
                onClick={async () => {
                  try {
                    const restored = await discard({
                      id: post.id,
                      expectedVersion: state.version,
                    })
                    hydratedId.current = null
                    setState(toEditorState(restored))
                    toast.success('Discarded unpublished edits.')
                  } catch (err) {
                    toast.error(getErrorMessage(err, 'Could not discard.'))
                  }
                }}
              >
                Discard changes
              </Button>
            ) : null}
            {post.status === 'published' ? (
              <Button
                type='button'
                variant='outline'
                disabled={isUnpublishing}
                onClick={async () => {
                  try {
                    await unpublish({
                      id: post.id,
                      expectedVersion: state.version,
                    })
                    hydratedId.current = null
                    await refetch()
                    toast.success('Unpublished.')
                  } catch (err) {
                    toast.error(getErrorMessage(err, 'Could not unpublish.'))
                  }
                }}
              >
                Unpublish
              </Button>
            ) : null}
            <Button
              type='button'
              disabled={isPublishing || post.status === 'archived'}
              onClick={async () => {
                try {
                  if (debounceRef.current) {
                    clearTimeout(debounceRef.current)
                  }
                  const saved = await autosave({
                    id: postId,
                    expectedVersion: state.version,
                    ...toAutosaveFields(state),
                  })
                  await publish({
                    id: post.id,
                    expectedVersion: saved.version,
                  })
                  hydratedId.current = null
                  await refetch()
                  toast.success('Published.')
                } catch (err) {
                  toast.error(getErrorMessage(err, 'Could not publish.'))
                }
              }}
            >
              {isPublishing ? (
                <Loader2 className='size-4 animate-spin' />
              ) : null}
              Publish
            </Button>
          </>
        }
      />

      <div className='grid gap-8 lg:grid-cols-2'>
        <div className='space-y-5'>
          <div className='space-y-2'>
            <Label htmlFor='blog-title'>Title</Label>
            <Input
              id='blog-title'
              value={state.title}
              onChange={(event) => patchState({ title: event.target.value })}
            />
          </div>

          <div className='space-y-2'>
            <div className='flex items-center justify-between gap-2'>
              <Label htmlFor='blog-slug'>Slug</Label>
              {!slugLocked ? (
                <Button
                  type='button'
                  size='sm'
                  variant='outline'
                  onClick={() =>
                    patchState({ slug: slugifyBlogTitle(state.title) })
                  }
                >
                  Generate from title
                </Button>
              ) : null}
            </div>
            <Input
              id='blog-slug'
              value={state.slug}
              disabled={slugLocked}
              onChange={(event) => patchState({ slug: event.target.value })}
            />
            {slugLocked ? (
              <p className='text-muted-foreground text-xs'>
                Locked after first publish.
              </p>
            ) : null}
          </div>

          <div className='space-y-2'>
            <Label htmlFor='blog-excerpt'>Excerpt</Label>
            <Textarea
              id='blog-excerpt'
              value={state.excerpt}
              rows={3}
              onChange={(event) => patchState({ excerpt: event.target.value })}
            />
          </div>

          <div className='space-y-2'>
            <Label>Cover</Label>
            <div className='flex flex-wrap gap-2'>
              <Button
                type='button'
                variant='outline'
                onClick={() => setCoverPickerOpen(true)}
              >
                Choose from bucket
              </Button>
              {state.cover ? (
                <Button
                  type='button'
                  variant='ghost'
                  onClick={() => patchState({ cover: '' })}
                >
                  Clear
                </Button>
              ) : null}
            </div>
            {state.cover ? (
              <div className='relative aspect-video overflow-hidden rounded-md border bg-slate-100'>
                <Image
                  src={state.cover}
                  alt='Cover preview'
                  fill
                  unoptimized
                  className='object-cover'
                  style={{ objectPosition: `center ${state.coverFocusY}%` }}
                />
              </div>
            ) : null}
            <div className='space-y-1'>
              <Label htmlFor='cover-focus'>
                Cover focus ({state.coverFocusY})
              </Label>
              <input
                id='cover-focus'
                type='range'
                min={0}
                max={100}
                value={state.coverFocusY}
                className='w-full'
                onChange={(event) =>
                  patchState({ coverFocusY: Number(event.target.value) })
                }
              />
            </div>
          </div>

          <div className='grid gap-4 sm:grid-cols-2'>
            <div className='space-y-2'>
              <Label htmlFor='blog-author'>Author</Label>
              <select
                id='blog-author'
                className='border-input bg-background h-9 w-full rounded-md border px-3 text-sm'
                value={state.authorId}
                onChange={(event) =>
                  patchState({ authorId: event.target.value })
                }
              >
                {(authors ?? []).map((author) => (
                  <option key={author.id} value={author.id}>
                    {author.name}
                  </option>
                ))}
              </select>
            </div>
            <div className='space-y-2'>
              <Label htmlFor='blog-published-at'>Published date</Label>
              <Input
                id='blog-published-at'
                type='date'
                value={state.publishedAt}
                onChange={(event) =>
                  patchState({ publishedAt: event.target.value })
                }
              />
            </div>
          </div>

          <BlogKindFields
            kind={state.kind}
            eventDate={state.eventDate}
            location={state.location}
            onChange={patchState}
          />

          <BlogBodyEditor
            blocks={state.body}
            onChange={(body) => patchState({ body })}
          />
        </div>

        <div className='space-y-3'>
          <h2 className='text-lg font-semibold'>Preview</h2>
          <BlogBodyPreview
            title={state.title}
            excerpt={state.excerpt}
            cover={state.cover}
            coverFocusY={state.coverFocusY}
            blocks={state.body}
          />
        </div>
      </div>

      <BucketObjectPickerDialog
        open={coverPickerOpen}
        onOpenChange={setCoverPickerOpen}
        objectKind='image'
        onSelect={(objectKey) => {
          patchState({ cover: bucketCdnUrl(objectKey) })
          setCoverPickerOpen(false)
        }}
      />
      {/* Prefixed uploads are managed in Bucket under marketing/blogs */}
      <span className='sr-only'>{BLOG_UPLOAD_PREFIX}</span>
    </div>
  )
}
