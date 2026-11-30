import { validateBucketTargetPrefix } from '@virtality/shared/utils'
import { z } from 'zod/v4'

/** A Bucket folder to upload into. Blank means the bucket root. */
export const bucketTargetPrefixField = z
  .string()
  .trim()
  .superRefine((prefix, ctx) => {
    const error = validateBucketTargetPrefix(prefix)
    if (error) ctx.addIssue({ code: 'custom', message: error })
  })

/** Upload files into one Bucket folder. */
export const bucketUploadFormSchema = z.object({
  targetPrefix: bucketTargetPrefixField,
  files: z
    .array(z.custom<File>((value) => value instanceof File))
    .min(1, { error: 'Choose at least one file' }),
})

export type BucketUploadFormValues = z.input<typeof bucketUploadFormSchema>
