'use client'

import { SendCodeEmailDialog } from '@/components/shared/send-code-email-dialog'
import { useSendTrialRedeemCodeEmail } from '@virtality/react-query'
import type { TrialRedeemCodeListItem } from '@virtality/shared/utils'

type SendTrialRedeemCodeEmailDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  trialRedeemCode: TrialRedeemCodeListItem
}

export function SendTrialRedeemCodeEmailDialog({
  open,
  onOpenChange,
  trialRedeemCode,
}: SendTrialRedeemCodeEmailDialogProps) {
  const { mutateAsync: sendEmail } = useSendTrialRedeemCodeEmail()

  return (
    <SendCodeEmailDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Send Access Code Email'
      description={
        <>
          Delivery-only System Email for{' '}
          <span className='font-mono'>{trialRedeemCode.code}</span>. The
          recipient is not bound to the code; re-send while unused and inside
          the one-week TTL.
        </>
      }
      failureMessage='Failed to send Access Code email'
      onSend={(recipientEmail) =>
        sendEmail({ id: trialRedeemCode.id, recipientEmail })
      }
    />
  )
}
