import { useZodForm } from '@/components/ui/use-zod-form'
import {
  blogPostEditorSchema,
  isBlogConflictError,
  toBlogAutosaveFields,
  toBlogPostEditorValues,
} from '@/lib/blog-post-editor-form'
import { notify } from '@/lib/notify'
import {
  useAutosaveBlogPost,
  useDiscardBlogPostChanges,
  usePublishBlogPost,
  useUnpublishBlogPost,
} from '@virtality/react-query'
import type { BlogPostAdminDetail } from '@virtality/shared/types'
import { useEffect, useEffectEvent, useRef, useState } from 'react'

const AUTOSAVE_DELAY_MS = 800

export type BlogSaveState = 'idle' | 'saving' | 'saved' | 'error'

/**
 * The blog editor's form and its server side. Every field change autosaves
 * after a pause, against the version last saved, so a save from elsewhere
 * shows up as a conflict instead of being overwritten.
 */
export function useBlogPostEditor(
  post: BlogPostAdminDetail,
  refetch: () => Promise<{ data?: BlogPostAdminDetail }>,
) {
  const form = useZodForm(blogPostEditorSchema, {
    defaultValues: toBlogPostEditorValues(post),
  })
  const versionRef = useRef(post.version)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [saveState, setSaveState] = useState<BlogSaveState>('idle')
  const { mutateAsync: autosave } = useAutosaveBlogPost()
  const { mutateAsync: publish } = usePublishBlogPost()
  const { mutateAsync: unpublish } = useUnpublishBlogPost()
  const { mutateAsync: discard } = useDiscardBlogPostChanges()

  const load = (next: BlogPostAdminDetail) => {
    versionRef.current = next.version
    form.reset(toBlogPostEditorValues(next))
  }

  const reload = async () => {
    const { data } = await refetch()
    if (data) load(data)
  }

  const cancelPendingSave = () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }

  const save = async (force = false) => {
    setSaveState('saving')
    try {
      const saved = await autosave({
        id: post.id,
        expectedVersion: versionRef.current,
        force,
        ...toBlogAutosaveFields(form.getValues()),
      })
      versionRef.current = saved.version
      setSaveState('saved')
      return saved
    } catch (error) {
      setSaveState('error')
      if (isBlogConflictError(error)) {
        notify.error('This post was updated elsewhere', undefined, {
          description: 'Reload to get the latest version, or overwrite it.',
          action: { label: 'Reload', onClick: () => void reload() },
        })
        notify.info('Or overwrite the server copy with your version.', {
          action: { label: 'Overwrite', onClick: () => void save(true) },
        })
      } else {
        notify.error('Autosave failed', error)
      }
      throw error
    }
  }

  const onFieldChange = useEffectEvent(() => {
    cancelPendingSave()
    timer.current = setTimeout(() => {
      save().catch(() => {
        // Reported by save.
      })
    }, AUTOSAVE_DELAY_MS)
  })

  useEffect(
    () =>
      form.subscribe({
        formState: { values: true },
        // A reset has no field name: only edits autosave.
        callback: ({ name }) => {
          if (name) onFieldChange()
        },
      }),
    [form],
  )

  useEffect(() => cancelPendingSave, [])

  /** Each rejects on failure, for the editor's actions to report. */
  const actions = {
    publish: async () => {
      if (!(await form.trigger())) {
        throw new Error('Fill in the highlighted fields first.')
      }
      cancelPendingSave()
      const saved = await save()
      await publish({ id: post.id, expectedVersion: saved.version })
      await reload()
    },
    unpublish: async () => {
      await unpublish({ id: post.id, expectedVersion: versionRef.current })
      await reload()
    },
    discard: async () => {
      cancelPendingSave()
      load(await discard({ id: post.id, expectedVersion: versionRef.current }))
    },
  }

  return { form, saveState, actions }
}
