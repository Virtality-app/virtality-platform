import { Spinner } from '@virtality/ui/components/spinner'

/** How many Bucket Objects a folder operation touches. */
export function BucketFolderObjectCount({
  isLoading,
  count,
  verb,
}: {
  isLoading: boolean
  count: number
  verb: string
}) {
  if (isLoading) return <Spinner />

  return (
    <p className='text-sm'>
      {count} Bucket Object{count === 1 ? '' : 's'} will be {verb}.
    </p>
  )
}
