import { useZodForm } from '@/components/ui/use-zod-form'
import { notify } from '@/lib/notify'
import {
  ADD_PARTNER_LOGO_DEFAULTS,
  addPartnerLogoFormSchema,
} from '@/lib/partner-logo-form'
import { getPartnerLogoUploadPrefix } from '@/lib/partner-logos'
import {
  useCreatePartnerLogo,
  useUploadBucketObjects,
} from '@virtality/react-query'
import { useEffect, useState } from 'react'
import { useWatch } from 'react-hook-form'
import type { z } from 'zod/v4'

type AssignmentQueue = { pendingKeys: string[]; total: number }

type AddPartnerLogoOutput = z.output<typeof addPartnerLogoFormSchema>

/**
 * Add Partner Logo's form and workflow. Picking or uploading several images
 * queues them; each Save assigns the current one and moves to the next.
 */
export function useAddPartnerLogo({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const form = useZodForm(addPartnerLogoFormSchema, {
    defaultValues: ADD_PARTNER_LOGO_DEFAULTS,
  })
  const [queue, setQueue] = useState<AssignmentQueue | null>(null)
  const { mutateAsync: createPartnerLogo } = useCreatePartnerLogo()
  const uploadMutation = useUploadBucketObjects()
  const category = useWatch({ control: form.control, name: 'category' })
  const uploadTargetPrefix = getPartnerLogoUploadPrefix(category)

  const resetAll = () => {
    form.reset(ADD_PARTNER_LOGO_DEFAULTS)
    setQueue(null)
    uploadMutation.reset()
  }

  useEffect(() => {
    if (!open) resetAll()
    // Reset only when the dialog closes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  /** Shows `objectKey` with empty alt text, keeping category and Add another. */
  const showLogo = (objectKey: string) =>
    form.reset({ ...form.getValues(), objectKey, alt: '', files: [] })

  const startQueue = (objectKeys: string[]) => {
    const [first, ...rest] = objectKeys
    if (!first) return
    showLogo(first)
    setQueue({ pendingKeys: rest, total: objectKeys.length })
  }

  const save = async ({
    objectKey,
    alt,
    category,
    addAnother,
  }: AddPartnerLogoOutput) => {
    try {
      await createPartnerLogo({ objectKey, alt, category })
    } catch (error) {
      notify.error('Failed to assign partner logo', error)
      return
    }
    notify.success('Partner logo assigned')

    const [next, ...rest] = queue?.pendingKeys ?? []
    if (queue && next) {
      showLogo(next)
      setQueue({ ...queue, pendingKeys: rest })
    } else if (addAnother) {
      resetAll()
    } else {
      onOpenChange(false)
    }
  }

  /** Uploads the staged files. Resolves true when at least one went up. */
  const upload = async () => {
    const files = form.getValues('files')
    if (files.length === 0) {
      form.setError('files', { message: 'Choose at least one image' })
      return false
    }

    try {
      const outcome = await uploadMutation.mutateAsync({
        targetPrefix: uploadTargetPrefix,
        files,
      })
      if (outcome.uploads.length === 0) {
        notify.error('Upload failed', outcome.failures[0]?.error)
        return false
      }

      startQueue(outcome.uploads.map((upload) => upload.objectKey))
      const uploaded = outcome.uploads.length
      const failed = outcome.failures.length
      if (failed > 0) {
        notify.warning(`${uploaded} uploaded, ${failed} failed`)
      } else {
        notify.success(
          uploaded === 1
            ? 'Logo uploaded. Add alt text and save to assign.'
            : `${uploaded} logos uploaded. Assign each in turn.`,
        )
      }
      return true
    } catch (error) {
      notify.error('Upload failed', error)
      return false
    }
  }

  return {
    form,
    save,
    upload,
    startQueue,
    isUploading: uploadMutation.isPending,
    uploadTargetPrefix,
    queuePosition:
      queue && queue.total > 1
        ? {
            current: queue.total - queue.pendingKeys.length,
            total: queue.total,
          }
        : null,
    hasQueuedLogos: (queue?.pendingKeys.length ?? 0) > 0,
  }
}
