'use client'

import { SendCodeEmailDialog } from '@/components/shared/send-code-email-dialog'
import { useSendPromotionCodeEmail } from '@virtality/react-query'
import type { PromotionCodeRecord } from '@virtality/shared/utils'

type SendPromotionCodeEmailDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  promotionCode: PromotionCodeRecord
}

export function SendPromotionCodeEmailDialog({
  open,
  onOpenChange,
  promotionCode,
}: SendPromotionCodeEmailDialogProps) {
  const { mutateAsync: sendEmail } = useSendPromotionCodeEmail()

  return (
    <SendCodeEmailDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Send Promotion Code Email'
      description={
        <>
          Delivery-only System Email for{' '}
          <span className='font-mono'>{promotionCode.code}</span>. The recipient
          is not bound to the code. Inactive codes cannot be emailed.
        </>
      }
      failureMessage='Failed to send Promotion Code email'
      sendDisabled={!promotionCode.active}
      onSend={(recipientEmail) =>
        sendEmail({ id: promotionCode.id, recipientEmail })
      }
    />
  )
}
