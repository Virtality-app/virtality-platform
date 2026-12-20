/**
 * Error code the API returns when the verification email didn't go out:
 * on sign-up (the account exists, but the person can't verify it yet) and
 * on Resend. Clients show the person that sending failed and let them try
 * again.
 */
export const VERIFICATION_EMAIL_NOT_SENT = 'VERIFICATION_EMAIL_NOT_SENT'
