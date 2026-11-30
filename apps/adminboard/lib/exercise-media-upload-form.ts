import { z } from 'zod/v4'
import { bucketTargetPrefixField } from './bucket-upload-form'

/** Upload one image or video for an Exercise draft into a Bucket folder. */
export const exerciseMediaUploadFormSchema = z.object({
  targetPrefix: bucketTargetPrefixField,
  file: z
    .custom<
      File | undefined
    >((value) => value === undefined || value instanceof File)
    .refine((file) => file !== undefined, { error: 'Choose a file to upload' }),
})

export type ExerciseMediaUploadFormValues = z.input<
  typeof exerciseMediaUploadFormSchema
>
