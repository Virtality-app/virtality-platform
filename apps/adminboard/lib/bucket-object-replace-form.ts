import { z } from 'zod/v4'

/** Replace a Bucket Object: the new file, and whether to delete the old one. */
export const bucketObjectReplaceFormSchema = z.object({
  file: z.custom<File>((value) => value instanceof File, {
    error: 'Choose a replacement file',
  }),
  deleteOldObject: z.boolean(),
})

export type BucketObjectReplaceFormValues = z.input<
  typeof bucketObjectReplaceFormSchema
>
