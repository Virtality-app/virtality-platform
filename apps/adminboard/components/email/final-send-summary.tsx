import { formatAdminEmailAttachmentSize } from '@virtality/shared/utils'
import type { FinalSendBreakdown } from './final-send-dialog'
import type { DraftAttachment } from './use-admin-email-draft-actions'

type FinalSendSummaryProps = {
  subject: string
  topicLabel: string
  breakdown: FinalSendBreakdown | null
  attachments: DraftAttachment[]
}

/** Who gets the email, on which topic, with what attached. */
export function FinalSendSummary({
  subject,
  topicLabel,
  breakdown,
  attachments,
}: FinalSendSummaryProps) {
  const attachmentBytes = attachments.reduce((sum, { size }) => sum + size, 0)
  const recipientCount = breakdown?.totalCount ?? 0

  return (
    <div className='rounded-lg border p-4 text-sm'>
      <p>
        <span className='text-muted-foreground'>Recipients:</span>{' '}
        <span className='font-medium'>
          {breakdown ? recipientCount : 'Resolving...'}
        </span>
      </p>
      {breakdown ? (
        <p className='text-muted-foreground mt-1 text-xs'>
          {breakdown.explicitCount} explicit
          {breakdown.audienceName
            ? ` + ${breakdown.audienceCount} from ${breakdown.audienceName}`
            : ''}
          {breakdown.overlapCount > 0
            ? ` − ${breakdown.overlapCount} in both`
            : ''}
          {` − ${breakdown.suppressedCount} opted out`}
        </p>
      ) : null}
      <p className='mt-2'>
        <span className='text-muted-foreground'>Topic:</span>{' '}
        <span className='font-medium'>{topicLabel}</span>
      </p>
      <p className='mt-2'>
        <span className='text-muted-foreground'>Subject:</span>{' '}
        <span className='font-medium'>{subject || '(empty)'}</span>
      </p>
      {attachments.length > 0 ? (
        <p className='mt-2'>
          <span className='text-muted-foreground'>Attachments:</span>{' '}
          <span className='font-medium'>
            {attachments.length} (
            {formatAdminEmailAttachmentSize(attachmentBytes)}) with every email
          </span>
          {breakdown ? (
            <span className='text-muted-foreground block text-xs'>
              About{' '}
              {formatAdminEmailAttachmentSize(
                // Base64 encoding in the email adds about a third.
                Math.ceil((attachmentBytes * 4) / 3) * recipientCount,
              )}{' '}
              of mail in total.
            </span>
          ) : null}
        </p>
      ) : null}
    </div>
  )
}
