import { ORPCError } from '@orpc/server'
import {
  createRandomStringGenerator,
  detectAdminEmailAttachmentContentType,
} from '@virtality/shared/utils'
import {
  CDN_URL,
  IMAGE_TYPE,
  IMAGE_UPLOAD_MAX_BYTES,
  IMAGE_UPLOAD_MAX_MB,
  type ImageType,
} from '@virtality/shared/types'
import type { VirtalityS3Client } from './s3/index.ts'

type ImageS3 = Pick<VirtalityS3Client, 'uploadFile' | 'deleteFile'>

/** Part of the object key, so one kind's record can't name another's file. */
export type ImageResource = 'patient' | 'user' | 'BugReport'

/**
 * What a form sends for its photo: a new file, or the stored URL when the
 * photo is unchanged, or nothing when it was removed. The URL only means
 * "unchanged"; its text is never stored or used as an object key.
 */
export type ImageInput = File | string | null | undefined

const randomKey = createRandomStringGenerator('a-z', 'A-Z', '0-9')
const KEY_LENGTH = 12
const EXTENSIONS = Object.values(IMAGE_TYPE).join('|').replaceAll('.', '\\.')

const isImageType = (type: string | null): type is ImageType =>
  type !== null && Object.hasOwn(IMAGE_TYPE, type)

/**
 * Checks size and real type (from the bytes; the browser-reported type is
 * caller-chosen) and picks the object key. Uploads nothing.
 */
export const prepareImage = async (file: File, resource: ImageResource) => {
  if (file.size > IMAGE_UPLOAD_MAX_BYTES) {
    throw new ORPCError('BAD_REQUEST', {
      message: `Images can be up to ${IMAGE_UPLOAD_MAX_MB} MB`,
    })
  }

  const body = new Uint8Array(await file.arrayBuffer())
  const contentType = detectAdminEmailAttachmentContentType(body)
  if (!isImageType(contentType)) {
    throw new ORPCError('BAD_REQUEST', {
      message: 'Only JPEG, PNG and WebP images are accepted',
    })
  }

  return {
    key: `${randomKey(KEY_LENGTH)}_${resource}${IMAGE_TYPE[contentType]}`,
    contentType,
    body,
  }
}

export type PreparedImage = Awaited<ReturnType<typeof prepareImage>>

/**
 * Uploads the images, then runs `save`. If either fails, the uploaded files
 * are deleted again, so no file is left without a record.
 */
export const saveWithImages = async <T>(
  s3: ImageS3,
  images: PreparedImage[],
  save: () => Promise<T>,
): Promise<T> => {
  const uploadedKeys: string[] = []
  try {
    for (const image of images) {
      // `uploadFile` logs its own failures and returns null.
      const uploaded = await s3.uploadFile({
        Key: image.key,
        Body: image.body,
        ContentType: image.contentType,
      })
      if (!uploaded) {
        throw new ORPCError('INTERNAL_SERVER_ERROR', {
          message: 'Failed to store the image',
        })
      }
      uploadedKeys.push(image.key)
    }
    return await save()
  } catch (error) {
    await Promise.all(uploadedKeys.map((Key) => s3.deleteFile({ Key })))
    throw error
  }
}

/**
 * Saves a record together with its photo. `save` gets the value for the image
 * column: a URL, null to clear it, or undefined to leave it alone. The old
 * file goes last, so a failed save never loses it.
 */
export const saveWithPhoto = async <T>({
  s3,
  resource,
  input,
  previousUrl,
  save,
}: {
  s3: ImageS3
  resource: ImageResource
  input: ImageInput
  previousUrl: string | null | undefined
  save: (image: string | null | undefined) => Promise<T>
}): Promise<T> => {
  if (typeof input === 'string' && input) return save(undefined)

  const file =
    input instanceof File ? await prepareImage(input, resource) : null
  const saved = await saveWithImages(s3, file ? [file] : [], () =>
    save(file ? `${CDN_URL}/${file.key}` : null),
  )
  await deleteStoredPhoto(s3, resource, previousUrl)
  return saved
}

/**
 * Deletes a record's photo, but only when the URL has exactly the form this
 * module writes for that kind of record. Anything else (a bare key, another
 * folder, a Google avatar) is left alone. The image columns are unique, so
 * a URL in this form belongs to the one record that holds it.
 */
export const deleteStoredPhoto = async (
  s3: ImageS3,
  resource: ImageResource,
  url: string | null | undefined,
) => {
  const prefix = `${CDN_URL}/`
  if (!url?.startsWith(prefix)) return

  const key = url.slice(prefix.length)
  const ownKey = new RegExp(
    `^[a-zA-Z0-9]{${KEY_LENGTH}}_${resource}(${EXTENSIONS})$`,
  )
  if (!ownKey.test(key)) return
  await s3.deleteFile({ Key: key })
}
