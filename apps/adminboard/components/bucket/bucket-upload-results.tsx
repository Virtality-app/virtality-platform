import type { BucketUploadResultItem } from '@virtality/shared/utils'
import { BucketUploadResultRow } from './bucket-upload-result-row'

export type BucketUploadOutcome = {
  uploads: BucketUploadResultItem[]
  failures: { filename: string; error: string }[]
}

/** What an upload made, and which files failed. */
export function BucketUploadResults({
  outcome,
}: {
  outcome: BucketUploadOutcome
}) {
  return (
    <div className='flex min-w-0 flex-col gap-4'>
      {outcome.uploads.length > 0 ? (
        <div className='flex flex-col gap-2'>
          <p className='text-sm font-medium'>Uploaded objects</p>
          {outcome.uploads.map((upload) => (
            <BucketUploadResultRow key={upload.objectKey} upload={upload} />
          ))}
        </div>
      ) : null}
      {outcome.failures.length > 0 ? (
        <div className='flex flex-col gap-2'>
          <p className='text-destructive text-sm font-medium'>Failed uploads</p>
          {outcome.failures.map((failure, index) => (
            <p
              key={`${index}-${failure.filename}`}
              className='text-destructive truncate text-sm'
              title={`${failure.filename}: ${failure.error}`}
            >
              {failure.filename}: {failure.error}
            </p>
          ))}
        </div>
      ) : null}
    </div>
  )
}
