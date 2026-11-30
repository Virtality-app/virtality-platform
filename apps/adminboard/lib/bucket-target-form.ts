import {
  buildFolderRenameDestinationPrefix,
  buildRenameDestinationObjectKey,
  normalizeBucketPrefix,
  validateBucketObjectKey,
  validateBucketTargetPrefix,
} from '@virtality/shared/utils'
import { z } from 'zod/v4'

type BucketTargetOptions = {
  /** The key or prefix the operation starts from. */
  current: string
  emptyMessage: string
  sameMessage: string
  /** Turns the typed value into the destination; throws with the reason. */
  resolve: (value: string) => string
}

/**
 * One text field (`target`) that names where a Bucket Object or folder goes.
 * Parses to `{ destination }`: the destination key or prefix.
 */
export function bucketTargetFormSchema({
  current,
  emptyMessage,
  sameMessage,
  resolve,
}: BucketTargetOptions) {
  return z.object({ target: z.string() }).transform((values, ctx) => {
    const fail = (message: string) => {
      ctx.addIssue({ code: 'custom', path: ['target'], message })
      return z.NEVER
    }

    const value = values.target.trim()
    if (!value) return fail(emptyMessage)

    let destination: string
    try {
      destination = resolve(value)
    } catch (error) {
      return fail(error instanceof Error ? error.message : 'Not a valid name')
    }

    return destination === current ? fail(sameMessage) : { destination }
  })
}

export type BucketTargetFormSchema = ReturnType<typeof bucketTargetFormSchema>

const throwIf = (message: string | null) => {
  if (message) throw new Error(message)
}

export const objectRenameFormSchema = (objectKey: string) =>
  bucketTargetFormSchema({
    current: objectKey,
    emptyMessage: 'Enter a new filename',
    sameMessage: 'Enter a different filename',
    resolve: (filename) => buildRenameDestinationObjectKey(objectKey, filename),
  })

export const objectMoveFormSchema = (objectKey: string) =>
  bucketTargetFormSchema({
    current: objectKey,
    emptyMessage: 'Enter a destination object key',
    sameMessage: 'Enter a different object key',
    resolve: (destination) => {
      throwIf(validateBucketObjectKey(destination))
      return destination
    },
  })

export const folderRenameFormSchema = (prefix: string) =>
  bucketTargetFormSchema({
    current: prefix,
    emptyMessage: 'Enter a new folder name',
    sameMessage: 'Enter a different folder name',
    resolve: (name) => buildFolderRenameDestinationPrefix(prefix, name),
  })

export const folderMoveFormSchema = (prefix: string) =>
  bucketTargetFormSchema({
    current: prefix,
    emptyMessage: 'Enter a destination folder prefix',
    sameMessage: 'Enter a different folder prefix',
    resolve: (destination) => {
      throwIf(validateBucketTargetPrefix(destination.replace(/\/$/, '')))
      return normalizeBucketPrefix(destination)
    },
  })
