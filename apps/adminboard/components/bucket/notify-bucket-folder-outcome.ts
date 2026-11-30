import { bucketFolderOutcomeToast } from '@/lib/bucket-folder-outcome'
import { notify } from '@/lib/notify'
import type { BucketFolderOperationOutcome } from '@virtality/shared/utils'

/** Toast a finished folder operation: success, or which objects failed. */
export function notifyBucketFolderOutcome(
  verb: Parameters<typeof bucketFolderOutcomeToast>[0],
  outcome: BucketFolderOperationOutcome,
) {
  const toast = bucketFolderOutcomeToast(verb, outcome)
  if (toast.kind === 'success') notify.success(toast.message)
  else notify.warning(toast.message, { description: toast.description })
}
