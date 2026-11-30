import { validateBucketTargetPrefix } from '@virtality/shared/utils'
import { z } from 'zod/v4'

/** Upload files into one Bucket folder. */
export const bucketUploadFormSchema = z.object({
  targetPrefix: z
    .string()
    .trim()
    .superRefine((prefix, ctx) => {
      const error = validateBucketTargetPrefix(prefix)
      if (error) ctx.addIssue({ code: 'custom', message: error })
    }),
  files: z
    .array(z.custom<File>((value) => value instanceof File))
    .min(1, { error: 'Choose at least one file' }),
})

export type BucketUploadFormValues = z.input<typeof bucketUploadFormSchema>
