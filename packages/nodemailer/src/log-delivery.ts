import { createAppLogger, withSpan } from '@virtality/shared/observability'
import type { SendMailOptions } from 'nodemailer'

const emailLogger = createAppLogger({
  serviceName: 'server',
  defaultAttributes: { component: 'email' },
})

type SentMessageInfo = {
  messageId: string
  accepted?: unknown[]
  rejected?: unknown[]
  response?: string
}

type MailTransport<Info extends SentMessageInfo> = {
  sendMail: (mail: SendMailOptions) => Promise<Info>
}

/**
 * A transport that logs each email it hands over or fails to. The subject
 * names the email; the recipient's address is left out.
 */
export function logDelivery<Info extends SentMessageInfo>(
  transport: MailTransport<Info>,
): MailTransport<Info> {
  return {
    sendMail: async (mail) => {
      const startedAt = Date.now()
      const describe = () => ({
        subject: mail.subject,
        durationMs: Date.now() - startedAt,
      })

      try {
        const info = await withSpan(
          'email.send',
          { 'email.subject': mail.subject },
          () => transport.sendMail(mail),
        )
        emailLogger.info('email.send.completed', {
          ...describe(),
          messageId: info.messageId,
          acceptedCount: info.accepted?.length,
          rejectedCount: info.rejected?.length,
          smtpResponse: info.response,
        })
        return info
      } catch (error) {
        emailLogger.error('email.send.failed', { ...describe(), error })
        throw error
      }
    },
  }
}
