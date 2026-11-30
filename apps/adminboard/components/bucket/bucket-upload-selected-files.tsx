import { formatBucketUploadFileCount } from '@/lib/bucket-upload-display'

/** The files picked for upload, one truncated line each. */
export function BucketUploadSelectedFiles({
  files,
  testId = 'bucket-upload-selected-file',
}: {
  files: File[]
  testId?: string
}) {
  if (files.length === 0) return null

  return (
    <div className='flex min-w-0 flex-col gap-1'>
      <p className='text-muted-foreground text-xs'>
        {formatBucketUploadFileCount(files.length)}
      </p>
      <ul className='flex max-h-32 min-w-0 flex-col gap-1 overflow-y-auto'>
        {files.map((file, index) => (
          <li
            key={`${index}-${file.name}`}
            data-testid={testId}
            className='text-muted-foreground truncate text-xs'
            title={file.name}
          >
            {file.name}
          </li>
        ))}
      </ul>
    </div>
  )
}
