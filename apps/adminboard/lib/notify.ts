import { toast } from 'sonner'
import { logFailureToast } from '@/lib/browser-logs'
import { failureReason } from '@/lib/notify-message'

type NotifyAction = { label: string; onClick: () => void }

export type NotifyOptions = {
  /** A second line under the message. */
  description?: string
  /** One button on the toast, such as Undo or Overwrite. */
  action?: NotifyAction
}

/**
 * Adminboard's only toast API. Call sites must not import `toast` from
 * `sonner` directly, so every toast shares one look and one wording.
 *
 * Name the object and the outcome: "Coupon name updated", "Failed to delete
 * audience".
 */
export const notify = {
  success: (message: string, options?: NotifyOptions) =>
    toast.success(message, options),

  /**
   * A failure. `message` says what failed; the error's own message, when it
   * has one, shows underneath as the reason. Every failure toast is also
   * logged (`adminboard.action.failed` or `.rejected`).
   */
  error: (message: string, error?: unknown, options?: NotifyOptions) => {
    logFailureToast(message, error)
    return toast.error(message, {
      description: failureReason(message, error),
      ...options,
    })
  },

  /** Partly done, or done with a caveat the person should read. */
  warning: (message: string, options?: NotifyOptions) =>
    toast.warning(message, options),

  /** Neutral news, such as "Copied to clipboard". */
  info: (message: string, options?: NotifyOptions) =>
    toast.message(message, options),
}
