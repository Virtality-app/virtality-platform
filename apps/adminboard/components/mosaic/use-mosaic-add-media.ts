import { useZodForm } from '@/components/ui/use-zod-form'
import type { MosaicMediaSelection } from '@/components/mosaic/mosaic-media-picker-dialog'
import {
  MOSAIC_ADD_MEDIA_DEFAULTS,
  mosaicAddMediaFormSchema,
} from '@/lib/mosaic-add-media-form'
import type { MosaicTrayItem } from '@/lib/mosaic-editor'
import { inferMosaicMediaKindFromContentType } from '@/lib/mosaic-media-picker'
import { notify } from '@/lib/notify'
import { useUploadBucketObjects } from '@virtality/react-query'
import { validateBucketTargetPrefix } from '@virtality/shared/utils'
import { useEffect } from 'react'
import type { z } from 'zod/v4'

const describeCount = (count: number, verb: string) =>
  count === 1
    ? `Media ${verb}. Add alt text and move it to the tray.`
    : `${count} media items ${verb}. Add alt text for each, then add them to the tray.`

/** Add-media form: pick or upload media, then give each item alt text. */
export function useMosaicAddMedia({
  open,
  onAdded,
}: {
  open: boolean
  onAdded: (items: MosaicTrayItem[]) => void
}) {
  const form = useZodForm(mosaicAddMediaFormSchema, {
    defaultValues: MOSAIC_ADD_MEDIA_DEFAULTS,
  })
  const uploadMutation = useUploadBucketObjects()

  useEffect(() => {
    if (open) return
    form.reset(MOSAIC_ADD_MEDIA_DEFAULTS)
    uploadMutation.reset()
    // Reset only when the dialog closes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const stage = (selections: MosaicMediaSelection[]) =>
    form.setValue(
      'items',
      selections.map((selection) => ({ ...selection, alt: '' })),
      { shouldDirty: true, shouldValidate: form.formState.isSubmitted },
    )

  const pick = (selections: MosaicMediaSelection[]) => {
    stage(selections)
    notify.success(describeCount(selections.length, 'selected'))
  }

  /** Uploads the staged files. Resolves true when any usable media went up. */
  const upload = async () => {
    const { targetPrefix, files } = form.getValues()
    const prefixError = validateBucketTargetPrefix(targetPrefix)
    if (prefixError) {
      form.setError('targetPrefix', { message: prefixError })
    }
    if (files.length === 0) {
      form.setError('files', { message: 'Choose at least one file' })
    }
    if (prefixError || files.length === 0) return false

    try {
      const outcome = await uploadMutation.mutateAsync({ targetPrefix, files })
      if (outcome.uploads.length === 0) {
        notify.error('Upload failed', outcome.failures[0]?.error)
        return false
      }

      const selections = outcome.uploads.flatMap((upload) => {
        const mediaKind = inferMosaicMediaKindFromContentType(
          upload.contentType,
        )
        return mediaKind ? [{ objectKey: upload.objectKey, mediaKind }] : []
      })
      if (selections.length === 0) {
        notify.error('Uploaded files are not supported mosaic media types')
        return false
      }

      stage(selections)
      form.setValue('files', [])
      if (outcome.failures.length > 0) {
        notify.warning(
          `${outcome.uploads.length} uploaded, ${outcome.failures.length} failed`,
        )
      } else {
        notify.success(describeCount(selections.length, 'uploaded'))
      }
      return true
    } catch (error) {
      notify.error('Upload failed', error)
      return false
    }
  }

  const addToTray = ({ items }: z.output<typeof mosaicAddMediaFormSchema>) =>
    onAdded(
      items.map((item) => ({
        id: crypto.randomUUID(),
        objectKey: item.objectKey,
        mediaKind: item.mediaKind,
        alt: item.alt,
      })),
    )

  return {
    form,
    pick,
    upload,
    addToTray,
    isUploading: uploadMutation.isPending,
  }
}
