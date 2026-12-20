/** Present when sign-up created the account but the email didn't go out. */
export const VERIFY_EMAIL_NOT_SENT_PARAM = 'not_sent'

/** The verify-email page for `email`, optionally in its "not sent" state. */
export function verifyEmailHref(
  email: string,
  { notSent = false }: { notSent?: boolean } = {},
): string {
  const params = new URLSearchParams({ email })
  if (notSent) params.set(VERIFY_EMAIL_NOT_SENT_PARAM, '1')
  return `/verify-email?${params.toString()}`
}
