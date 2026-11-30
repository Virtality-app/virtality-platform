import type { BucketFolderOperationOutcome } from '@virtality/shared/utils'

const MAX_LISTED_FAILURES = 3

function objects(count: number): string {
  return `${count} object${count === 1 ? '' : 's'}`
}

export type BucketFolderOutcomeToast =
  | { kind: 'success'; message: string }
  | { kind: 'warning'; message: string; description: string }

/** The toast for a finished folder operation: success, or which objects failed. */
export function bucketFolderOutcomeToast(
  verb: 'Deleted' | 'Moved' | 'Renamed',
  outcome: BucketFolderOperationOutcome,
): BucketFolderOutcomeToast {
  const { sourcePrefix, objectCount, successes, failures } = outcome

  if (failures.length === 0) {
    return {
      kind: 'success',
      message: `${verb} ${objects(objectCount)} in ${sourcePrefix}`,
    }
  }

  const listed = failures
    .slice(0, MAX_LISTED_FAILURES)
    .map((failure) => failure.objectKey)
  const more = failures.length - listed.length

  return {
    kind: 'warning',
    message: `${verb} ${successes.length} of ${objects(objectCount)} in ${sourcePrefix}`,
    description: `Failed: ${listed.join(', ')}${more > 0 ? ` and ${more} more` : ''}`,
  }
}
